---
name: chapter-writer
description: Writes one book chapter about one relative, at least ten pages unless the material is genuinely thin, every fact sourced, with the service record as the spine for anyone who served, family lore labelled as lore, records and family stories set side by side, and any bridging passages held for the user's approval. Use when the user asks for a chapter, a life story or a book section about a relative, or to revise one.
---

# Chapter writer

One chapter per relative, titled with just their name. The chapter tells the life once, in order, as a story a
reader wants to keep reading, and every fact in it can be traced to a source.

Read first: the memoir-style-guide skill (voice and mechanics), the relative's dossier (chapter-dossier skill; create
it if missing), their entry in `data/relatives.json`, their sources and transcriptions, `data/timeline.json`, their
Familypedia article and their photos.

## Output
`data/book/chapters/<NN>-<person id>.md`, where `NN` is the chapter's place in the book (book-builder keeps the
order). Markdown, with footnotes `[^S014]` for sources and a `## Records` list at the end.

## Length
**At least ten book pages** (about 3,500 words) when the material supports it. Length comes from research, never from
padding: more records, more context about the person's own town and years, more of the family's words. If the real
material can't reach ten pages, write the short honest version, say so in the dossier, and suggest folding it into a
shared chapter ("Others in the Family") or the neighbouring generation's chapter.

## Structure
1. **Opening.** Say plainly what kind of material this chapter rests on and who it passed through: "What the family
   knows of Thomas Ashby came down from his daughter Margaret, and from a box of papers she kept." Then: "Where the
   records and the family part company, this chapter says so."
2. **The life, in order.** Strictly chronological, using the timeline's dates and its `date_display` wording.
3. **Anyone who served:** the **service record is the spine**. Research it fully first (records-archives skill):
   enlistment, unit, training, every posting, battles or campaigns of that unit while they were in it (from unit
   histories and war diaries), wounds, awards, discharge, pension. Tell the service years from the record, and set the
   family's stories beside it.
4. **Ending.** Death, burial, and what came down to the family (a habit, a saying, an object), sourced.
5. **Records.** `## Records` lists every source the chapter cites, one line each with id, title, holder and URL.

## Three kinds of fact, never blurred
- **Documented:** in a record. Stated plainly, footnoted.
- **Told:** someone named told the family. "Margaret remembered that…", footnoted to the interview with timestamp.
- **Lore:** the family's story with no clear teller or record. Labelled as lore every time: "The family has always
  said that he won the farm in a card game; no deed or record of it has been found."
Where a record and the family disagree, **print both** and say so. Never silently correct anyone.

## Bridges are held for approval
A bridge is any passage that is not directly sourced: a transition, an inference ("He must have taken the train"),
a scene set from context. Write each one between `<!-- BRIDGE -->` and `<!-- /BRIDGE -->` markers, and list them in
the dossier's `DOSSIER.md` under "Bridges awaiting approval". Don't treat the chapter as final until the user has
approved or cut each one; then remove the markers from approved bridges.

## Before calling it done
- Every factual sentence has a footnote; every footnote id exists in `data/sources.json` and appears in `## Records`
  and in the dossier's `SOURCES.md`.
- Every quotation is word for word from a transcript or document, with its timestamp or page.
- No date is more precise than its source. Living people: only what they agreed to; no addresses or contacts.
- Report: word count and estimated pages, sources cited, conflicts shown, bridges awaiting approval, and gaps.
  Never edit a chapter marked FROZEN.
