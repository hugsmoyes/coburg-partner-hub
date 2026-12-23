"""Build the Coburg FC Ops Hub site from one data file.

    python3 src/build.py            # writes index.html, portal/index.html, events/index.html
    python3 src/build.py --live CONFIG.json OUT
                                    # also writes the private live version (reads and writes the Google Sheet)

Sources (all in src/):
  data.json    every tab of the shared spreadsheet, as rows (first row = column names). SAMPLE data.
  hub.html     the Ops Hub page (staff): navigation, Home, club map, sponsors, events, room hire, members, reports
  areas/       one set of files per department added since: football, womens, commercial, club
  portal.html  the Partner Portal page (what a sponsor sees)
  crest.b64    the club crest as a data URI
  favicon.b64  a 64px square crest for the browser tab icon (favicon.png and apple-touch-icon.png sit at the root)

The demo pages carry the sample data inside them and save nothing. The live version reads the
Google Sheet named in the config file, which is kept outside this public repo:
  {"sheet": "<spreadsheet id>", "folder": "<Drive folder id>", "links": {"prospects": "<url>", "templates": "<url>"},
   "footballSheet": "<optional: separate spreadsheet id for the football tabs and other personal details, shared with fewer people>"}
Keep the live page private; never publish it on the public site.
"""
import json
import os
import sys

SRC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(SRC)
DATA_MODEL = "https://github.com/hugsmoyes/coburg-partner-hub/blob/main/docs/data-model.md"
DEMO = {"sheet": "", "folder": "", "links": {"datamodel": DATA_MODEL}}
ANCHOR = "2026-12-17"  # the date the sample data was written for; pages move dates on by whole weeks from here

# Departments kept in their own files: src/areas/<name>.html (sections), .css and .js. Add new departments here.
AREAS = ["football", "womens", "commercial", "club"]

# What a sponsor may see. Renewal stages are reduced to the four the portal words differently;
# "At risk", notes, values and next actions never leave the staff side.
PORTAL_PARTNER_COLS = ["id", "partner", "tier", "contact_name", "contact_email", "contract_start", "contract_end", "renewal_stage", "is_sample"]
PUBLIC_STAGE = {"Renewed": "Renewed", "Proposal sent": "Proposal sent", "Negotiating": "Proposal sent", "Meeting booked": "Meeting booked"}
PORTAL_DELIVERABLE_COLS = ["id", "partner_id", "deliverable", "category", "season", "due_date", "status", "is_sample", "proof_url", "round", "reach", "done_date", "proof_note"]
PORTAL_EVENT_COLS = ["id", "event", "date", "time", "venue", "rsvp_by", "description", "who", "allocation_rule", "is_sample"]


def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return f.read()


def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"wrote {path} ({len(text):,} bytes)")


def script_json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def objs(rows):
    head = rows[0]
    return [{k: (r[i] if i < len(r) else "") for i, k in enumerate(head)} for r in rows[1:]]


def portal_data(data):
    partners = []
    for p in objs(data["Partners"]):
        if p["renewal_stage"] == "Lost":
            continue
        q = {k: p.get(k, "") for k in PORTAL_PARTNER_COLS}
        q["renewal_stage"] = PUBLIC_STAGE.get(p["renewal_stage"], "Open")
        partners.append(q)
    keep = {p["id"] for p in partners}
    mine = lambda t: [r for r in objs(data[t]) if r.get("partner_id") in keep]
    events = [{k: e.get(k, "") for k in PORTAL_EVENT_COLS} for e in objs(data["Events"]) if e.get("status") != "Cancelled"]
    return {
        "Partners": partners,
        "Deliverables": [{k: r.get(k, "") for k in PORTAL_DELIVERABLE_COLS} for r in mine("Deliverables")],
        "Packages": objs(data["Packages"]),
        "Assets": mine("Assets"),
        "Events": events,
        "RSVPs": mine("RSVPs"),
        "Invoices": [{k: v for k, v in r.items() if k != "notes"} for r in mine("Invoices")],
        "Requests": mine("Requests"),
        "anchor": ANCHOR,
    }


def hub_page(data, crest, cfg, mode):
    area = lambda ext: "\n".join(read(os.path.join("areas", f"{a}.{ext}")) for a in AREAS)
    page = read("hub.html").replace("__AREA_CSS__", area("css")).replace("__AREA_SECTIONS__", area("html")).replace("__AREA_SCRIPTS__", area("js"))
    return (page.replace("__MODE__", mode).replace("__CREST__", crest).replace("__FAVICON__", read("favicon.b64").strip())
            .replace("__CONFIG__", script_json(cfg)).replace("__DATA__", script_json(data)))


REDIRECT = """<!DOCTYPE html>
<html lang="en-AU"><head><meta charset="utf-8"><title>Coburg FC Ops Hub</title>
<link rel="icon" type="image/png" href="../favicon.png">
<meta http-equiv="refresh" content="0; url=../#calendar">
<script>location.replace("../"+(location.hash&&location.hash!=="#week"?location.hash.replace(/^#reports$/,"#ereports"):"#calendar"))</script></head>
<body><p>The Events &amp; Functions Hub is now part of the <a href="../#calendar">Coburg FC Ops Hub</a>.</p></body></html>
"""


def main():
    data = json.loads(read("data.json"))
    crest = read("crest.b64").strip()
    write(os.path.join(ROOT, "index.html"), hub_page(data, crest, DEMO, "demo"))
    write(os.path.join(ROOT, "events", "index.html"), REDIRECT)
    portal = read("portal.html").replace("__CREST__", crest).replace("__FAVICON__", read("favicon.b64").strip()).replace("__DATA__", script_json(portal_data(data)))
    write(os.path.join(ROOT, "portal", "index.html"), portal)
    if "--live" in sys.argv:
        i = sys.argv.index("--live")
        cfg = json.load(open(sys.argv[i + 1], encoding="utf-8"))
        cfg.setdefault("links", {}).setdefault("datamodel", DATA_MODEL)
        write(sys.argv[i + 2], hub_page(data, crest, cfg, "live"))


if __name__ == "__main__":
    main()
