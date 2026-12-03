---
name: familypedia
description: Writes or updates a Wikipedia-style article for one relative, every sentence footnoted back to a source id, with an infobox, a life told in order, conflicts set side by side, family links, photos and a records section. Use when the user asks for a Familypedia page, a biography or article about a relative, or to refresh one after new sources arrive.
---

# Familypedia

One article per person, in `data/familypedia/<person id>.md`, written like a good encyclopedia entry: neutral, third
person, past tense, and footnoted so a reader can check every claim. The Relatives tab of the console shows it on the
person's page.

## Before writing
Read the person in `data/relatives.json`, every source in `data/sources.json` that names them and its transcription,
their events in `data/timeline.json` if it exists, their photos in `data/photos.json`, their books in
`data/books.json`, and their leads. Read the existing article if there is one: update it, don't start over.

## Shape

```markdown
# Thomas Hartwell Ashby

![Thomas Ashby in uniform, about 1918](data/photos/3c1d….jpg)

**Thomas Hartwell Ashby** (20 March 1900 – September 1972) was a farmer and machinist, born in Mapleton, Ontario,
who moved his family to Sacramento, California, in the 1920s.[^S001][^S014]

| | |
|---|---|
| Born | 20 March 1900, Mapleton, Perth County, Ontario[^S001] |
| Died | September 1972, Sacramento, California[^S022] |
| Parents | [William Ashby](#/relatives/william-ashby), [Ellen Price](#/relatives/ellen-price) |
| Spouse | [Mary Ellen Doyle](#/relatives/mary-ellen-doyle) (m. 1921)[^S009] |

## Early life
## Service          (anyone who served: unit, dates, places, from the service record)
## Marriage and family
## Later life and death
## Conflicting records
## Family stories   (what the family tells, labelled as such, and who told it)
## Records          (every source used, one line each)
## Open questions   (the open leads, linked)

[^S001]: Birth registration, Thomas Ashby, 1900. Ontario vital statistics. [S001](#/sources/S001)
```

## Rules for the text
- **Every factual sentence carries a footnote** to a source id (`[^S001]`), or to a URL with the date it was read.
  No source, no sentence.
- **Never state a date more precisely than the source.** "About 1923", "in the 1920s".
- **Conflicts are written out**, not resolved: "The 1920 census gives his age as 21, which would put his birth in
  1899;[^S014] the birth register gives 1900.[^S001]"
- **Family stories go in their own section**, introduced as stories ("The family has long said that…"), with who
  told them.
- Link relatives as `[Name](#/relatives/<id>)` and sources as `[S001](#/sources/S001)`.
- Context about the world (a war, a flood, a town's industry) only when it touches this person, and it is cited too.
- **Living people:** if the person may be living, write only what they have agreed to, mark the article private at the
  top (`> Private: living person`), and never include addresses, phone numbers or emails.

## After writing
Check that every footnote id exists in `data/sources.json` and every footnote is used. List what's still unknown under
Open questions, linking leads. Update `data/index.json`. Report the sections written, footnotes used, conflicts shown
and gaps.
