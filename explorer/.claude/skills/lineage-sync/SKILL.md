---
name: lineage-sync
description: Keeps every view of the family record (the console's tabs, Familypedia articles, the timeline, the GEDCOM export, the gallery, the book, the weekly update and the site) in step with the data after any change to relatives, sources, photos, transcripts or replies. Use after any change to the data, before telling the user something is done, or when they say sync, refresh or rebuild.
---

# Lineage sync: one body of data, many views

The data in `data/` is the one source. Everything a reader sees is a view built from it. **Edit the data, then rebuild
the views. Never edit a view.**

## The data (edit only here)
`data/relatives.json`, `sources.json`, `artifacts.json`, `photos.json`, `books.json`, `tree.json`,
`timeline.json`, `transcriptions/`, `leads/`, `outreach/`, `book/chapters/` and `book/dossiers/`, all following
`docs/SCHEMA.md`.

## The views, and what rebuilds them

| View | Rebuild |
|---|---|
| The console's Relatives, Sources and Photos tabs | nothing: they read the data; check `data/index.json` is current |
| `data/index.json` counts | recount relatives, sources, artifacts, photos, books |
| `data/sources.json` tree | regroup every source by branch, person and type |
| `data/timeline.md` | timeline-organizer skill |
| `data/familypedia/<id>.md` | familypedia skill, for each relative whose facts or sources changed |
| `data/exports/family.ged` | regenerate from relatives and tree (GEDCOM 5.5.1; living people exported as "Living") |
| `data/photos/` albums and portraits | photo-labeler skill, section 3 |
| `data/book/build/` | book-builder skill, only when the user asks |
| `data/updates/` | the weekly update (Step 6), from what changed since the last one |
| `data/site/` | Step 9's build, only when the user asks; a production deploy needs their go-ahead |

## How to run
1. **Find what changed** since the last sync (`data/index.json` → `updated`, and file times).
2. **Check integrity:** every source id cited by a fact exists; every person id in a source, photo, lead or link
   exists; every artifact path exists; no photo or source is orphaned. Report problems; fix only the obvious ones
   (a missing back-link) and ask about the rest.
3. **Rebuild only what the change touches.** One new source for one relative means their Familypedia article, the
   tree, the GEDCOM and the index, not the whole book.
4. **Update** `data/index.json` (`updated`, `counts`) and report what each view did: rebuilt, unchanged or failed.
   A view that failed keeps its previous version.

## Rules
- Fix a name, date or caption in the data, then sync. Never patch a built page, PDF or export.
- Anything shareable (the site, the weekly update, a GEDCOM for a relative) leaves out living people's details and
  private correspondence.
- Nothing in `data/` is ever committed to git.
