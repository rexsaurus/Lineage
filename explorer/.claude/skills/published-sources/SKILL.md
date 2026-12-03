---
name: published-sources
description: Searches published material for a relative (county and family histories, city directories, yearbooks, newspapers, periodicals, open indexes) and ingests what it finds as secondary sources, after checking the rights, with page-cited passages added to the books index, the sources tree and the relative's facts. Use when the user asks to find a relative in books or newspapers, adds a book, or wants a county history or old newspaper searched.
---

# Published sources

A published book or newspaper is a **secondary source**: evidence of what was printed at the time, not proof. Old
county histories were often compiled from the family's own stories, so mark what merely repeats tradition, and where
print disagrees with a primary record, keep both.

## 1. Search (free and open first)
- **Books:** Internet Archive full text, HathiTrust full view, Google Books full view, Project Gutenberg, FamilySearch
  Books. Search the surname with the place, and the full name in quotes.
- **Newspapers:** Chronicling America (Library of Congress), state and provincial digital newspaper projects,
  Trove (Australia), Papers Past (New Zealand), the British Newspaper Archive's free index, local library archives.
- **Open indexes:** FreeBMD, FreeCEN, FreeREG, Find a Grave and BillionGraves (as leads, not proof), state death
  indexes, cemetery society transcriptions.
- Log each search, including the ones that found nothing, in the person's `data/leads/<person id>.md`.

## 2. Rights before copying anything
Decide and write down the status, with the date you checked:
- US, published before 1930 (as of 2026): public domain.
- US, 1930–1963: public domain only if not renewed in its 28th year; check the Copyright Office public records and
  the Stanford renewal database, and record both searches.
- US, 1964 on, and anything unclear: in copyright. Use short quotations and paraphrase only.
- Elsewhere: that country's rules; say so rather than guessing.
"Free to read online" is not the same as public domain.

## 3. Ingest
- **Book or long document:** add `{"id": "B0NN", "title", "author", "year", "url", "artifact", "mentions": [{"person",
  "pages", "note"}]}` to `data/books.json`. Download only open items (archive-open-book skill), saved under
  `data/books/`, and record which edition: page numbers depend on it.
- **Article or entry:** a source in `data/sources.json` (`type: "newspaper"` or `"book"`), with the paper or book,
  date, page and column in the title, the URL, and a transcription of the passage in `data/transcriptions/`
  (the whole passage if public domain; a summary and short quotations if not).
- **Facts:** add each new fact to the person in `data/relatives.json`, citing the source with the page
  (`"source": "S031", "note": "p. 212"`). Print that repeats family lore stays `family story`.
- **Conflicts:** where print and a primary record disagree, keep both and add a line to `conflicts`.

## Rules
Obey robots.txt and rate limits (one request every 2 seconds per site). No logins, CAPTCHAs or paywalls: a paywalled
newspaper hit becomes a lead with `how: "login"` and the exact citation. Never borrow-and-capture a lending-library
book. Never pay for anything.

## Report
Where you searched, what you found (title, date, page, URL), the rights status of each, what it confirms, adds or
contradicts, and the leads it raised.
