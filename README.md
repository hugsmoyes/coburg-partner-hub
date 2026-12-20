# Coburg FC Ops Hub (demo)

A working demo of an operations hub for Coburg Football Club, in one page:

- **Home:** one "This week" list across sponsors, events and room hire, with one-tap actions.
- **Sponsors:** renewals, new-business prospects, partners, deliverables by round, invoice schedule, sellable inventory, and a proposal builder that sets up the season when a deal is signed.
- **Events:** a club calendar (fixture, functions, room hire, sponsor deadlines, public holidays) with clash checks, event checklists, run sheets, budgets and guest lists, partner hospitality, Parkview Room hire quotes, and suppliers.
- **Reports:** a one-page board summary (revenue vs target, renewals, pipeline, cash, members, events and room hire; prints to one A4 page), partner season reports, a commercial summary, post-event reports and an events and hire summary.

**Partner Portal (demo):** [portal/](portal/) shows what a sponsor would see. It is built from the same data, with internal fields removed.

The old Events & Functions Hub address (`events/`) now opens the Events section of the Ops Hub.

All partners, contacts, amounts and dates are made up. Nothing entered in the demo is saved.

## How it's built

- `src/data.json`: every tab of the shared spreadsheet (sample data)
- `src/hub.html`, `src/portal.html`: the two pages
- `python3 src/build.py`: rebuilds `index.html`, `portal/index.html` and `events/index.html`
- Data model: [docs/data-model.md](docs/data-model.md)

Built by Hugo Moyes.
