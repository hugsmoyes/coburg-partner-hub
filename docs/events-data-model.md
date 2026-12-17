# Coburg FC Events & Functions Hub: data model

The Events & Functions Hub (`events/`) uses the same spreadsheet as the Partner Hub and Partner Portal. Same rules: columns are looked up **by name**, don't rename or delete columns or tabs, add new columns at the end, and every sample row has `is_sample = SAMPLE`. Dates are `YYYY-MM-DD`; money is AUD ex GST unless the column says otherwise.

## How the tables connect

```
TaskTemplates ──(copied when an event is created)──▶ EventTasks ──▶ Events ◀── RunSheet
                                                                    ▲  ▲  ▲
                                             RSVPs ──▶ Partners ────┘  │  └── EventBudget ──▶ Suppliers ──▶ Partners
VenueHire ──▶ Partners (partner bookings)       Fixtures (home games block the room)
HireRates: price list used by the quote builder
```

## Tabs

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

### Settings (shared key/value tab), events keys
`facility_hire_target_2027, parkview_capacity, events_net_target_2027, hire_reply_within_days`
