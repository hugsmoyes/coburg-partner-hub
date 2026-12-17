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
| proof | legacy: photo / link |
| notes | |
| is_sample | |
| proof_url | link to the photo, post or EDM that proves delivery |
| round | e.g. `Rd 5` → Fixtures.round |
| owner | club team responsible: Commercial, Events, Digital & media, Ground ops |
| inventory_id | → Inventory.id (counts toward stock sold) |
| reach | people reached (social, EDM, video), shown in the portal |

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
