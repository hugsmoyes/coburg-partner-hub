# Coburg FC Ops Hub: data model

The Ops Hub (staff tool, `index.html`: sponsors, events, room hire) and the Partner Portal (sponsor view, `portal/`) read one spreadsheet. The sample copy of every tab lives in `src/data.json`; `python3 src/build.py` rebuilds both pages from it. Each tab below is one table. The first row holds the column names, and both tools look columns up **by name**, so:

- don't rename or delete columns or tabs
- new columns can be added at the end of a tab
- every sample row has `is_sample = SAMPLE`; delete those rows (keep the header) to go live
- every row that the hub edits needs a unique `id`: the live hub finds the row by `id` at the moment it saves and writes only the cells that changed, so sorting, filtering or editing other columns in the Sheet is safe
- don't leave blank rows in the middle of a tab: new rows are added after the last filled row

Dates are `YYYY-MM-DD`. Money is in Australian dollars, ex GST unless the column says otherwise. IDs are short text keys (`P01`, `D001`, …) and are never reused.

Moving to Microsoft 365 later: each tab maps to one SharePoint List or one Excel table with the same columns.

## How the tables connect

```
Prospects ──(won)──▶ Partners ◀── Deliverables ──▶ Inventory ◀── Blocks
                        ▲  ▲  ▲         │                  ▲
                        │  │  │         └── round ──▶ Fixtures
                        │  │  └── Invoices ──▶ Proposals ──▶ NamingRights
                        │  └── Activity
                        └── Assets, RSVPs ──▶ Events, Requests   (portal)
PackageItems: template used to create a season's Deliverables when a deal is signed
```

`partner_id` is the key that joins everything to a partner.

## Staff hub tabs

### Partners
One row per partner (current, lapsed or newly won).

| column | meaning |
|---|---|
| id | `P01`… |
| partner | business name |
| tier | Ground, Platinum, Gold, Bronze, Partner, Tailored |
| industry | used for category exclusivity checks |
| relationship_owner | club staff member who owns the relationship |
| contact_name, contact_email | main contact |
| value_2026 | last season's value |
| value_2027_target | this season's agreed or target value |
| contract_start, contract_end | current contract |
| renewal_stage | Not started, Contacted, Meeting booked, Proposal sent, Negotiating, At risk, Renewed, Lost |
| last_contact | date of last logged contact |
| next_action, next_action_date | the follow-up |
| notes | internal only (never shown in the portal) |
| is_sample | SAMPLE or blank |
| contact_phone | main contact's phone (sample numbers use the reserved fictional range (03) 5550 xxxx) |
| contract_url | link to the signed agreement (https only) |

`renewal_stage`, health and `notes` are internal: the portal never shows them.

### Deliverables
Everything promised to a partner in a season.

| column | meaning |
|---|---|
| id | `D001`… |
| partner_id | → Partners.id |
| deliverable | what was promised |
| category | Admin, Signage, Digital, Hospitality, Activation, Reporting, Community |
| season | e.g. 2027 |
| due_date | |
| status | Scheduled, Due, Done, Missed, Not started |
| proof | legacy: photo / link (not shown to partners) |
| notes | |
| is_sample | |
| proof_url | link to the photo, post or EDM that proves delivery |
| round | e.g. `Rd 5` → Fixtures.round |
| owner | club team responsible: Commercial, Events, Digital & media, Ground ops |
| inventory_id | → Inventory.id (counts toward stock sold) |
| reach | people reached (social, EDM, video), shown in the portal |
| done_date | the day it was delivered; blank until status is Done |
| proof_note | short note the partner sees, for things without a photo (e.g. "10 memberships issued by email") |

**Proof of delivery.** A delivered item has proof when it has a `proof_url` or a `proof_note`. Admin and Reporting items don't need any. The round checklist puts each item with its `round`, or with the first round on or after its due date. `notes` stays internal; partners see `done_date`, `proof_url`, `reach` and `proof_note`. Use links, not uploads, until the club has private storage, and check that a partner can open the link.

### Activity
Contact log. `partner_id` may also hold a prospect id (`X01`…).
`id, date, partner_id, type (Call, Email, Meeting, Proposal sent, Note), summary, by, is_sample`

### Invoices (shared with the portal)
The instalment schedule. Invoices are still raised in the club's accounting system; this table tracks when to send each one and who has paid.

| column | meaning |
|---|---|
| id | `V001`… |
| partner_id | → Partners.id |
| invoice_no | accounting system number, filled when sent |
| issued | date to send / date sent |
| due | payment due date |
| amount_ex_gst | the hub adds 10% GST for display |
| status | Scheduled, Sent, Paid, Overdue (the hub also treats Sent + past due as overdue) |
| season | |
| instalment | e.g. `2 of 4` |
| paid_date | |
| proposal_id | → Proposals.id |
| notes | e.g. chase history |
| is_sample | |

### Prospects
New-business pipeline (target: 10+ new partners a year).
`id (X01…), business, industry, source, contact_name, contact_email, stage (Identified, Approached, Meeting booked, Proposal sent, Won, Not now), est_value, package_interest, last_contact, next_action, next_action_date, owner, partner_id (filled when won), notes, is_sample, suburb, website, why_fit, pitch_angle, priority (A, B, C)`

`package_interest`: Platinum, Gold, Bronze, Partner, Naming rights, Tailored, In-kind, Grant. The researched prospect list (a separate Sheet, ids from X101) uses the same columns, so its rows can be copied straight in.

The hub flags a prospect when its industry is in `Settings.blocked_industries` (club policy: no gambling) or matches a partner whose tier is in `Settings.exclusive_tiers`.

### Proposals
`id (PR0001…), date, partner_id, partner_name, package, naming_right_id, items ("1× Block name; 2× Block name"), discount_pct, term_years, payment_plan (Upfront, 2 instalments, 4 instalments), total_per_season_ex_gst, status (Draft, Awaiting approval, Approved, Sent, Signed, Declined), doc_url, by, approval (GM, or GM and board), approved_date`

**Approval step.** Saving a proposal sets it to Awaiting approval; it can't be marked Sent or Signed until it is Approved. `approval` is "GM and board" when per-season value × term is at or above Settings `board_approval_over`, otherwise "GM". Marking it Sent moves the partner to Proposal sent and logs the contact.

Marking a proposal **Signed** sets up the season: creates Deliverables (from PackageItems + the blocks in `items`), schedules Invoices, sets contract dates and stage, and marks the naming right Sold.

### Inventory
Sellable stock with a season capacity.
`id (I01…), item, category, unit, capacity, rate_card_price, block_id (→ Blocks.id), notes, is_sample`
Sold = count of this season's Deliverables with that `inventory_id`.

### PackageItems
What each package delivers; the template for season setup.
`package, item, category, qty, due, inventory_id, owner_role, is_sample`
`due` is a date, a round (`Rd 5`), `spread` (spread across rounds) or `home game` (next home game without an activation).

### Fixtures
`round, date, opponent, home_away, venue, broadcast (Yes/blank), notes, is_sample`. The 2027 fixture is not released yet: these rows are SAMPLE.

### Packages, Blocks, NamingRights, Settings
- Packages: `package, price_ex_gst, inclusions, source, is_sample, price_label, max_partners, min_term_years`. Every package with a numeric price (except Ground) appears in the proposal builder; `price_label` is how the price is quoted (e.g. "from $25,000").
- Blocks: `id, block, category, unit_price, unit, inclusion_text, is_sample`
- NamingRights: `id, naming_right, price_per_season, status (Available, Held, Sold), holder_partner_id, is_sample, season`
- Settings (key/value): `season, today_override, revenue_target_2027, new_partner_target, renewal_window_days, blocked_industries, exclusive_tiers, fixture_note, season_start, board_approval_over, approval_note, artwork_deadline (used in the artwork request email), approver_name (used to address budget approval emails; blank = "General Manager"), platinum_naming_allowance (value of the naming right included in Platinum; a larger one is charged the difference), multi_year_discount_2 and multi_year_discount_3 (percent off filled in when a 2- or 3-season term is picked), gm_discount_limit (percent; a bigger discount shows a warning), rate_card_note`

Prices in Packages, Blocks, Inventory and NamingRights follow the 2027 rate card (a separate Google Sheet). Only the Gold and Platinum prices are published club prices; the rest are estimates.

### Contacts
`id (C001…), partner_id, name, role (Decision maker, Marketing, Accounts, Other), email, phone, notes, is_sample`

Extra people at a partner beyond the main contact on Partners. Email drafts go to the Marketing contact for artwork and the Accounts contact for invoices when one exists, otherwise to the main contact. Internal only: not sent to the portal.

## Partner Portal tabs

- Assets: `id, partner_id, asset, spec, due_date, status (Needed, Needs changes, Received, Approved), file_name, uploaded_date, club_note, is_sample`
- Requests: `id, partner_id, date, type, summary, needed_by, status (New, In progress, Done, Declined), response, is_sample`

The portal is built with internal fields removed: no renewal stage beyond Renewed / Proposal sent / Meeting booked / Open, no values, notes or next actions, and Lost partners are left out. In the real version the server sends each sponsor only their own rows.

## How the events tables connect

```
TaskTemplates ──(copied when an event is created)──▶ EventTasks ──▶ Events ◀── RunSheet
                                                                    ▲  ▲  ▲
                                             RSVPs ──▶ Partners ────┘  │  └── EventBudget ──▶ Suppliers ──▶ Partners
VenueHire ──▶ Partners (partner bookings)       Fixtures (home games block the room)
HireRates: price list used by the quote builder
```

## Events, functions and room hire tabs

### Events (shared with the Partner Portal)
The portal's columns come first (`id, event, date, time, venue, rsvp_by, description, who, allocation_rule, is_sample`); the events hub adds:

| column | meaning |
|---|---|
| type | Club function, Partner event, Match day hospitality, Fundraiser, Community |
| status | Idea, Planning, Confirmed, Done, Cancelled |
| owner | club staff member running it |
| capacity | seats / tickets available |
| ticket_price_inc_gst | public ticket price |
| tickets_sold | from the ticketing system (Intix) |
| template | which TaskTemplates checklist it was built from |
| partner_id | presenting / naming partner → Partners.id |
| debrief | what worked and what to change next time |
| budget_approval | Not sent, Awaiting approval, Approved. The GM signs off every event budget before money is committed |
| budget_approval_date | date sent for approval, or date approved |

### RSVPs (shared with the Partner Portal)
`id, event_id, partner_id, allocation, status (Awaiting reply, Attending, Declined), guests, names, dietary, responded, is_sample`

### EventTasks
`id, event_id, task, due_date, owner (Events, Commercial, Digital & media, Ground ops, Finance), status (To do, Doing, Done), notes, is_sample`

### TaskTemplates
`template, days_before, task, owner, is_sample`. `days_before` counts back from the event date (negative = after the event). Edit these to change the checklist every new event gets.

### RunSheet
`id, event_id, time, item, who, location, notes, is_sample`

### EventBudget
`id, event_id, line, type (Income, Cost), category, budget, actual, supplier_id, status (Estimate, Quoted, Booked, Paid), notes, is_sample`

### Suppliers
`id, supplier, category, contact_name, contact_email, phone, partner_id, notes, is_sample`. When `partner_id` is set the supplier is also a club partner: book them first.

### VenueHire (Parkview Room)
`id, enquiry_date, client, contact_name, contact_email, phone, event_type, date, start, end, guests, package, quote_ex_gst, deposit, deposit_paid, balance_due, status (Enquiry, Quoted, Deposit paid, Confirmed, Completed, Lost), partner_id, source, notes, is_sample`

Revenue counts once a deposit is paid. The hub flags a booking when the room is already taken that day or it's a home game (the room is used for match day hospitality).

### HireRates
`item, unit (booking, hour, head, percent), price_ex_gst, notes, is_sample`

### Settings keys used by the events side
`facility_hire_target_2027, parkview_capacity, events_net_target_2027, hire_reply_within_days`

### Calendar
Club calendar entries that aren't events, hires or fixtures: sponsor deadlines and renewal windows, public holidays, AFL key dates and Parkview Room closures. Shown on the Events calendar. Dates here are real (not shifted in the demo).
`id, date, end_date, category (Sponsor touchpoint, Public holiday, AFL key date, Parkview blackout), title, details, status, source, parkview_blocked (Yes, No), is_sample`
A `Parkview blackout` row with `parkview_blocked = Yes` blocks the room. Entries longer than a week show on their first and last day only.

The hub also flags a club event booked in the Parkview Room on a home game day, unless it's match day hospitality.

## Membership and match day tabs

Intix stays the system members buy and renew in. The hub imports Intix CSV exports (Members ▸ Import from Intix) to track renewals, win-backs and progress against the Strategic Plan target of 1,000+ members. 1,032 members in 2026 and the 1,000 target come from the Strategic Plan; every other membership row is SAMPLE.

```
Members ◀── Payments        (one row per member per season: the season counts)
   ▲
   └── MemberContacts       (personal calls and emails)
MemberCampaign: the season's reminder steps; each step's list is worked out on the day
MemberTypes: prices and what each type includes
Matchday: crowd and ticket numbers per home game
```

### Members
`id, first_name, last_name, email, mobile, suburb, postcode, member_since, marketing_opt_in (Yes, No), renewal_status (blank, Not renewing, Do not contact), status_note, intix_id, added, source (Intix import, Manual), is_sample`

One row per person. Status is worked out from Payments, not stored: a member this season; due to renew (paid last season, not this one); lapsed (paid two seasons ago, not last season). The import matches people by email, then by first name + last name + postcode. `renewal_status` keeps a member off reminder lists.

### Payments
`id, member_id, season, membership_type, amount_inc_gst, paid_date, channel (Online, At the ground, Phone, Bank transfer, Complimentary), ref, is_sample`

One row per membership per season. A member counts towards a season when they have a row for it. Life members get a $0 row each season. The weekly chart counts from each season's first `paid_date`.

### MemberContacts
`id, date, member_id, channel (Call, Email, SMS, In person), summary, outcome (Will renew, Thinking about it, Left message, No answer, Not renewing, Do not contact, Renewed), by, is_sample`

### MemberCampaign
`id, season, step, audience, channel, send_on, subject, body, sent_date, sent_count, is_sample`

`audience` is read as text: starting with "Every" = this season's and last season's members plus lapsed; containing "lapsed" = lapsed members (add "opt-in" to keep to members who opted in to marketing); containing "Joined" = new this season; "10+" = only members of 10 or more seasons; anything else = last season's members who haven't renewed. Merge fields in `subject` and `body`: `{first_name}`, `{type}`, `{renew_link}` (Settings `member_renew_link`), `{round1}`.

### MemberTypes
`type, price_2027_inc_gst, price_2026_inc_gst, game_entry, inclusions, is_sample`. Import file membership names are matched to `type` by text ("2027 Adult Membership" → Adult). Add a `price_<season>_inc_gst` column each year.

### Matchday
`id, season, round, date, opponent, presale_tickets, gate_tickets, ticket_revenue_inc_gst, member_scans, comp_3058, other_comps, attendance, notes, is_sample`

`attendance` is a head count if one was taken; left blank, the hub adds up the five entry columns. `comp_3058` is free entry for 3058 residents (the club ran this in 2025; check it still applies).

### Settings keys used by membership
`member_target_2027, members_2026_actual, member_note, member_renew_link, ticket_price_adult, ticket_price_concession`

## Football tabs

Admin and logistics only. **Never store medical details, bank details, tax file numbers or dates of birth here.** The hub records that a form is in, what a player can do at training, and when they're expected back. These tabs hold players' contact details, so for real use put them in a separate spreadsheet shared with fewer people, and set `footballSheet` in the live config.

```
PlayerCheckItems ──(one row per player per form)──▶ PlayerChecks ──▶ Players ◀── GearIssued ──▶ Gear ──▶ Suppliers
                                                                      └── PlayerSponsorships ──▶ Partners
GameTaskTemplates ──(copied when a plan starts)──▶ GameTasks ─┐
GameRoles ──▶ GameRoster ──▶ FootballStaff                    ├──▶ a game: Fixtures.round or PracticeMatches.id
GamePlans ────────────────────────────────────────────────────┘
Training: also shown on the club calendar
```

- Players: `id (PL01…), first_name, last_name, jumper, position, list_status (Primary, Development, Train-on, Left), new_this_season, phone, email, suburb, emergency_contact, emergency_phone, training_status (Full, Modified, Unavailable), status_updated, expected_back, available_note (what they can do, never why), notes, is_sample, u21 (Yes = 21 or under on 1 January)`
- PlayerCheckItems: `item, applies_to (Everyone, Listed, New), needed_before (Training, Playing, First payment, Media day), due_date, why, is_sample`. A listed player is cleared to play when every `Playing` item is Done.
- PlayerChecks: `id, player_id, season, item, status (Needed, Sent, Done, Not needed), done_date, is_sample`
- FootballStaff: `id (FS01…), name, role, engaged_as, phone, email, wwcc_expiry, first_aid_expiry, accreditation, accreditation_expiry, active, notes, is_sample`
- GameRoles: `role, needed_home, needed_away, staff_role_match (text used to suggest people), is_sample`
- PracticeMatches: `id, date, opponent, home_away, venue, notes, is_sample`
- GameRoster: `id, game, role, staff_id, status (Asked, Confirmed), notes, is_sample`
- GamePlans: `id, game, first_bounce, arrive, transport, depart, transport_status, food, jumper, opposition_contact, message_note, is_sample`
- GameTaskTemplates: `home_away (Both, Home, Away), days_before, task, owner, is_sample`; GameTasks: `id, game, task, due_date, owner, status, notes, is_sample`
- Training: `id, date, start, end, type, venue, lead, status (Planned, Changed, Cancelled, Done), attended, notes, is_sample`
- Gear: `id, item, category, size, in_stock, reorder_at, unit_cost, supplier_id, notes, is_sample`; GearIssued: `id, gear_id, person_id, qty, issued_date, returned_date, notes, is_sample`
- Settings: `list_primary_max` (30), `list_development_max` (14): the VFL's 2026 limits for a standalone club

## Club deadlines

ClubJobs: `id, department, job, when, basis (Rule, Law, Published date, Club goal, Suggested), source, source_url`. Real, public information, not sample data. Dates are not shifted in the demo.

## Women's side tabs

- WomensRoadmap: `id, phase, step, owner, due_date, decision_by, status (To do, Doing, Done), notes`. A proposal, not sample data; dates are not shifted in the demo.
- WomensInterest: `id, name, interested_as, contact, source, stage (New, Contacted, Keen, Not now), next_action, next_action_date, notes, is_sample`. Adults only. Holds contact details, so it goes in the restricted spreadsheet with the football tabs.
- WomensFunding: `id, line, type (Cost, Funding), amount, status (Estimate, Asked, Confirmed), notes, is_sample`

## Player sponsorship, takings and merchandise tabs

- PlayerPackages: `id, package, price_ex_gst, max_per_player, inclusions, source, is_sample`
- PlayerSponsorships: `id, season, player_id, package, partner_id (blank for a person or business that isn't a partner), buyer_name, buyer_email, price_ex_gst, status (Offered, Agreed, Invoiced, Paid, Lost), date (of the last status change), profile_live, jumper_given, thanked (dates each promise was kept), notes, is_sample`. The only record of who sponsors a player. Offers hold a place until they are marked Lost.
- Takings: `id, season, round (→ Matchday), merch_inc_gst, bar_inc_gst, canteen_inc_gst, stock_cost (ex GST), notes, is_sample`
- MerchStock: `id, item, size, in_stock, reorder_at, sell_price_inc_gst, unit_cost (ex GST), supplier_id, is_sample`. Playing and training gear is in Gear, not here.

## Match day, network, people, facilities, community and planning tabs

Each list is described once in `LISTS` in `src/areas/club.js` (columns, choices, checks); the same form adds and edits all of them. In the live version People, Keys, MatchIssues, CommunityOrgs and WomensInterest belong in the restricted Sheet (`footballSheet`).

| tab | what it holds | columns |
|---|---|---|
| MatchTaskTemplates | Standard jobs for a home game. `days_before` for jobs before the day, `mins` (minutes from the first bounce) for the run sheet | `id, days_before, mins, task, owner, is_sample` |
| MatchTasks | The jobs for one game. A blank `mins` means a job before game day | `id, season, round, due_date, mins, task, owner, status, notes, is_sample` |
| MatchStaffNeeds | Standard roster: role, how many, start and end in minutes from the first bounce, `check_needed` WWCC or RSA | `id, role, area, needed, start_mins, end_mins, check_needed, is_sample` |
| Shifts | One row per place on the roster. `person_id` → People.id | `id, season, round, date, role, area, start_mins, end_mins, check_needed, person_id, status, notes, is_sample` |
| MatchReviews | One per home game. `change_next` shows on the next game's plan. Crowd and takings come from Matchday and Takings | `id, season, round, date, weather, worked, didnt, change_next, sponsor_feedback, rating, written_by, is_sample` |
| MatchIssues | Incidents and their fixes. No names or injury details. `council_told` is needed when emergency services came | `id, season, round, date, time, type, what, action_taken, severity, emergency_services, council_told, fix_needed, fix_owner, fix_due, status, is_sample` |
| NetworkMembers | Business Network and Lions Den. `partner_id` when already a sponsor, `prospect_id` once moved to Prospects | `id, group, name, contact_name, contact_email, contact_phone, industry, joined, fee_ex_gst, status, paid_date, renewal_date, partner_id, prospect_id, could_sponsor, next_action, next_action_date, notes, is_sample` |
| NetworkGuests | Who is invited to which event: → Events.id, NetworkMembers.id | `id, event_id, member_id, status, brought, is_sample` |
| SponsorResults | What a sponsor told us the partnership did for them. Internal | `id, partner_id, season, date, type, what, amount, is_sample` |
| People | Volunteers, staff and contractors outside football. Adults only. No card numbers, dates of birth, medical or bank details | `id, name, kind, area, phone, email, status, availability, wwcc_status, wwcc_expiry, club_linked, rsa_expiry, first_aid_expiry, induction_date, child_safety_date, notes, is_sample` |
| FacilityJobs | Repairs and regular checks. With `repeat_days`, finishing one creates the next | `id, place, job, priority, reported, who_fixes, supplier_id, owner, due_date, status, cost, repeat_days, done_date, notes, is_sample` |
| GroundBookings | Bookings that aren't an event, room hire, training or game | `id, date, start, end, place, who, purpose, status, notes, is_sample` |
| Keys | Who holds what. Never codes or passwords | `id, item, kind, opens, person_id, issued_date, returned_date, status, notes, is_sample` |
| FacilityContacts | Council and trades | `id, organisation, contact_for, contact_name, phone, email, hours, notes, is_sample` |
| CommunityPrograms | `org_id` → CommunityOrgs.id, `partner_id` is the sponsor behind it. Can't be marked Delivered while `child_safe` is No | `id, program, type, org_id, date, start, owner, partner_id, people_planned, people_reached, players, child_safe, status, evidence_url, story, is_sample` |
| CommunityOrgs | Schools, junior clubs, community groups, charities | `id, name, kind, suburb, contact_name, email, phone, status, last_contact, next_action, next_action_date, notes, is_sample` |
| WomensSquad | Squad target by position | `id, position, needed, is_sample` |
| WomensRoles | Coaches and staff to find. `candidate_id` → WomensInterest.id | `id, role, kind, needed_by, status, candidate_id, notes, is_sample` |
| WomensBudget | Second season and VFLW entry season. The first season is WomensFunding | `id, stage, type, line, amount, status, notes, is_sample` |

WomensInterest also has `position` and `level` at the end.

Sponsor results prices delivered items from Blocks (the `RATE` list in `club.js`). Items without a price are listed, never guessed.
