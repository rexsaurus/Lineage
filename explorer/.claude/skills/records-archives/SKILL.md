---
name: records-archives
description: Works out which records should exist for a relative (vital, church, census, military, immigration, court, prison, school, land, newspaper, cemetery), which of them the family already holds, and which archive, office or library holds the rest, then files each missing one as a lead. Use when the user asks what records exist for someone, where a record would be kept, what is still missing, or before any outreach.
---

# Records and archives

Two questions for every relative: **what does the family already hold**, and **what else exists and who holds it**.
The answer is a survey of records, every gap filed as a lead the user (or the agentic-outreach skill) can act on.

## 1. What the family holds
Read the person's entry in `data/relatives.json`, every source in `data/sources.json` that names them, and the
artifacts behind those. Also note records the family *mentions* but doesn't hold ("the Bible has all the names", "his
papers burned in the fire"). Lost and destroyed records get a lead too, with `status: "dead"` and the reason: that
saves the next person years.

## 2. What should exist
Walk the person's life from the timeline (timeline-organizer skill) and list the records each event normally leaves,
for that country, state or province and period:

| Life event | Records to look for |
|---|---|
| Birth, baptism | civil birth registration, church baptism register, delayed birth certificate |
| Each census year alive | national and state/provincial census |
| Schooling | school registers, yearbooks, alumni lists |
| Marriage | licence, civil register, church register, newspaper notice |
| Military service | service file, draft or enlistment registration, pension, unit rosters and war diaries, discharge |
| Immigration, travel | passenger lists, naturalization, border crossings, passports |
| Work, property | city directories, land deeds, tax rolls, union or company records |
| Court, prison | court dockets, prison registers and inmate cards (records of real people: handle with care) |
| Death | civil death certificate, burial register, cemetery record, obituary, probate |

Only list a record that would plausibly exist for this person in that place and period; say why in one line.

## 3. Who holds it
For each record, name the holder and the route: national, state and provincial archives, county clerks and vital
statistics offices, diocesan and church archives, historical and genealogical societies, university special
collections, libraries, and free online indexes. Check the holder's own website for what they hold and how to ask.
Prefer free and public routes. Note a paid or login-only route as such, and give the free route if there is one.

## 4. File the leads
Write each missing record to `data/leads/<person id>.json` (schema in `docs/SCHEMA.md`), next id `L1…` for that person:
`category`, a specific `title` ("St. Mary's, Mapleton: 1921 marriage register"), `where`, `url`, `how` (online,
email, visit, order, login, phone), `cost` if known, `confidence` that the record exists, `status: "open"` and a
concrete `next_action`. Also write `data/leads/<person id>.md`, a readable version grouped by holder so the user can
make one call or one email per archive.

## Rules
- Obey robots.txt, at most one request every 2 seconds per site, a project-only User-Agent. No CAPTCHAs, logins or
  paywalls: a record behind one is a lead with `how: "login"` for the user to look up by hand.
- Never pay, order, submit a form or create an account. Requests go through agentic-outreach, as drafts.
- Don't assume a record exists because it usually would; say how confident you are.
- Records about living people, and court, prison, asylum or medical records, are marked sensitive in the lead's note.

## Report
Records held, records missing (by category), leads added with their holders, lost or destroyed items, and the three
leads most likely to break a brick wall.
