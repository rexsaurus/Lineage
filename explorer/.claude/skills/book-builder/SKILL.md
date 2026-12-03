---
name: book-builder
description: Assembles the family book from the chapters in data/book/: the order of chapters, front matter, photo plates with captions, a sources section, an index of people and places, and a print-ready PDF, with checks before every build. Use when the user asks to build, assemble, compile or rebuild the family book, asks what's left before it's finished, or changes a chapter that should flow into the PDF.
---

# Book builder

The book is a view of the data. It is assembled from `data/book/chapters/`, the relatives, sources and photos, and is
rebuilt, never edited by hand.

## Files: `data/book/`
```
book.json          title, subtitle, author line, chapter order, which photos are plates
chapters/          NN-<person id>.md  (chapter-writer skill)
dossiers/          per-chapter research (chapter-dossier skill)
front/             title page, copyright page, dedication, foreword (written with the user)
build/             the assembled Markdown, HTML and the PDF (rebuilt every time)
```

## Always start with status
Report, before doing anything: chapters present, each one's status from its dossier (drafted, approved, frozen),
bridges still awaiting approval, chapters under ten pages, and what is missing. Ask which to build if any chapter is
unapproved.

## Build
1. **Order.** `book.json` holds `chapters` in order. Default: oldest generation first, by birth year from
   `data/relatives.json`; a part titled "Those Who Came Before" for ancestors. The user's order always wins.
2. **Front matter.** Title page from `book.json`; a copyright page with the year and "Privately printed"; a contents
   page generated from the chapter headings. A foreword or dedication only if the user wrote or approved it.
3. **Plates.** For each chapter, the photos listed in `book.json` (default: the relative's portrait), from
   `data/photos/`, captioned from `data/photos.json` exactly. Generated illustrations, if any, say so in the caption
   and on the copyright page.
4. **Sources.** A closing "Sources" section: every source cited anywhere, grouped by chapter, from each chapter's
   `## Records`. Footnotes are numbered per chapter.
5. **Index.** People (by surname, then given name) and places, with the chapters they appear in, generated from the
   chapters' text and the relatives index.
6. **Render.** Assemble `build/book.md`, then render to `build/book.html` and `build/book.pdf` with whatever is
   installed (Pandoc with a LaTeX or WeasyPrint engine, or a headless browser's print-to-PDF). Ask before installing
   anything. A 6×9 inch page, a serif body face, generous margins, chapter openings on a right-hand page.
7. **Preflight.** Check: every footnote resolves to a source; every image file exists and is at least 200 ppi at its
   printed size; no `<!-- BRIDGE -->` markers remain; no living person's contact details or addresses appear; page
   count. Report each failure with its chapter.

## Rules
- Never edit `build/` by hand; fix the chapter or the data and rebuild.
- Never edit a FROZEN chapter.
- The book is private until the user decides otherwise; living people's details never appear in a shareable copy.

## Report
Chapters included and their pages, plates, sources, index entries, preflight results, and the path to the PDF.
