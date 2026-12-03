---
name: timeline-organizer
description: Builds one sourced, sequential timeline for a relative or the whole family from the relatives index, sources and transcripts, resolving relative dates ("when she was twelve", "right after the war") with the arithmetic shown, keeping hedged dates hedged and flagging conflicts. Use when the user asks for a timeline, a chronology, "what happened when", or before writing a chapter or a Familypedia page.
---

# Timeline organizer

People don't tell their lives in order, and records arrive out of order too. The timeline puts every event on one
line, each date showing how it was worked out, so the Familypedia pages, the chapters and the captions all agree.

## The file: `data/timeline.json`

```json
{"events": [
  {"id": "E001", "date": "1923", "date_display": "about 1923", "precision": "derived",
   "date_basis": "age 23 in S014 [00:12:40] + born 1900 (S001) = about 1923",
   "event": "Thomas Ashby moves from Mapleton to Sacramento.",
   "people": ["thomas-ashby"], "place": "Sacramento, California",
   "sources": ["S014", "S001"], "confidence": "probable", "conflicts": ""}
]}
```

- `id` is `E001…`, stable forever. Never renumber; new events take the next number.
- `date` is sortable (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`); `date_display` is how prose may say it.
- `precision` is exact, year, approx, decade, derived or unknown.
- `confidence` is confirmed, probable or family story, as in `data/relatives.json`.

## Workflow

1. **Gather.** Read `data/relatives.json` (every fact), `data/sources.json`, the transcriptions they point to, and
   `data/tree.json`. For one relative, take their facts plus every event that names them.
2. **Extract.** Every discrete happening is one event: births, baptisms, marriages, deaths, burials, moves, jobs,
   schooling, service, census appearances, illnesses, disasters. Told twice: one event, both sources.
3. **Anchor.** List the fixed points first: dates stated outright in records, and public events with known dates
   (a named war, a famous flood), labelled `historical context` in `date_basis`.
4. **Resolve relative dates** against the anchors and show the working: "when I was twelve" is birth year + 12,
   `derived`, displayed "about 1943". "The year her mother got sick" chains to that event: name its `E` id in
   `date_basis` so a correction flows through.
5. **Never invent precision.** No month or day unless a source gives one. Hedges carry over: "around 1972" stays
   "about 1972".
6. **Conflicts.** When sources disagree, keep one event, put both dates in `conflicts` with their source ids, set
   confidence to the weaker of the two, and add the same line to the person's `conflicts` in `relatives.json`. Do not
   pick a winner.
7. **Sort and check.** Sort by `date`, undated events last. Check that every event has at least one source, every
   person id exists in `relatives.json`, and no one is born after a child or dies before an event they attend
   (flag these, don't fix them silently).
8. **Readable copy.** Write `data/timeline.md`, decade by decade, for the user to read.

## Report
Events added, the date range covered, undated events, conflicts, impossible sequences found, and the questions only
the family can answer.
