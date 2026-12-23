# Coburg FC Ops Hub (demo)

A working demo of an operations hub for Coburg Football Club, in one page:

- **Home:** one "This week" list across every department, with one-tap actions; club deadlines from public league, legal and Council sources; and a club map showing every department, what's built and what's next.
- **Income overview:** every commercial stream against its target, and the biggest open amounts to chase.
- **Sponsors:** renewals, new-business prospects, partners, deliverables by round, proof of delivery (a checklist after each round, plus what still has no proof), invoice schedule, sellable inventory, and a proposal builder that sets up the season when a deal is signed.
- **Sponsor results:** what each partner paid, what was delivered at rate card prices, reach, and what the sponsor says it did for them. Internal only.
- **Business network:** Business Network and Lions Den members, fees, event guest lists and possible sponsors, who move to the prospect list in one click.
- **Match day:** a planner for each home game (league requirements, jobs, run sheet timed from the first bounce, roster, sponsor promises), post-match reviews, and incidents with fixes that carry over to the next game.
- **People:** volunteers and staff, rosters, inductions and check expiry. Nobody is confirmed for a shift without the check it needs.
- **Facilities:** bookings and clashes, maintenance and repeating safety checks, keys, contacts.
- **Community:** programs, schools and clubs, and evidence for grants and sponsors.
- **Weekly summary:** an editable email for the GM built from every department.
- **Data import:** CSV lists of people, network members, prospects, schools and clubs, daily sales and paid invoices, with a check step before anything is saved.
- **Events:** a club calendar (fixture, functions, room hire, sponsor deadlines, public holidays) with clash checks, event checklists, run sheets, budgets and guest lists, partner hospitality, Parkview Room hire quotes, and suppliers.
- **Player sponsorship:** packages, who has a sponsor, sales and what was promised.
- **Merchandise and bar:** takings per home game, spend per person, and stock.
- **Football:** the week at a glance, players and their paperwork, availability, training, a plan for every game, staff checks and gear.
- **Women's side:** a proposed roadmap, a register of interest, and costs against funding.
- **Reports:** a one-page board summary (revenue vs target, renewals, pipeline, cash, members, events and room hire; prints to one A4 page), partner season reports, a commercial summary, post-event reports and an events and hire summary.

**Partner Portal (demo):** [portal/](portal/) shows what a sponsor would see. It is built from the same data, with internal fields removed.

The old Events & Functions Hub address (`events/`) now opens the Events section of the Ops Hub.

All players, partners, contacts, amounts and dates are made up, except the Club deadlines page, which lists public rules and links each source, and the women's side roadmap, which is a proposal. Nothing entered in the demo is saved.

## How it's built

- `src/data.json`: every tab of the shared spreadsheet (sample data)
- `src/hub.html`, `src/portal.html`: the two pages
- `src/areas/`: departments kept in their own files (football, the women's side, and player sponsorship with merchandise and bar). To add one: create its `.html`, `.css` and `.js`, list it in `AREAS` in `src/build.py`, then add it to `NAV` and `DEPTS` in `src/hub.html`
- `python3 src/build.py`: rebuilds `index.html`, `portal/index.html` and `events/index.html`
- Data model: [docs/data-model.md](docs/data-model.md)

Built by Hugo Moyes.
