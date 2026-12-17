# Coburg FC Partner Hub: data model

The Partner Hub (staff tool, `index.html`) and the Partner Portal (sponsor view, `portal/`) read the same spreadsheet. Each tab below is one table. The first row holds the column names, and both tools look columns up **by name**, so:

- don't rename or delete columns or tabs
- new columns can be added at the end of a tab
- every sample row has `is_sample = SAMPLE`; delete those rows (keep the header) to go live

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
`id (X01…), business, industry, source, contact_name, contact_email, stage (Identified, Approached, Meeting booked, Proposal sent, Won, Not now), est_value, package_interest, last_contact, next_action, next_action_date, owner, partner_id (filled when won), notes, is_sample`

The hub flags a prospect when its industry is in `Settings.blocked_industries` (club policy: no gambling) or matches a partner whose tier is in `Settings.exclusive_tiers`.

### Proposals
`id (PR0001…), date, partner_id, partner_name, package, naming_right_id, items ("1× Block name; 2× Block name"), discount_pct, term_years, payment_plan (Upfront, 2 instalments, 4 instalments), total_per_season_ex_gst, status (Draft, Sent, Signed, Declined), doc_url, by`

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
- Packages: `package, price_ex_gst, inclusions, source, is_sample`
- Blocks: `id, block, category, unit_price, unit, inclusion_text, is_sample`
- NamingRights: `id, naming_right, price_per_season, status (Available, Held, Sold), holder_partner_id, is_sample, season`
- Settings (key/value): `season, today_override, revenue_target_2027, new_partner_target, renewal_window_days, blocked_industries, exclusive_tiers, fixture_note, season_start`

## Partner Portal tabs (owned by the portal)

- Assets: `id, partner_id, asset, spec, due_date, status (Needed, Needs changes, Received, Approved), file_name, uploaded_date, club_note, is_sample`
- Events: `id, event, date, time, venue, rsvp_by, description, who, allocation_rule, is_sample`
- RSVPs: `id, event_id, partner_id, allocation, status (Awaiting reply, Attending, Declined), guests, names, dietary, responded, is_sample`
- Requests: `id, partner_id, date, type, summary, needed_by, status (New, In progress, Done, Declined), response, is_sample`
