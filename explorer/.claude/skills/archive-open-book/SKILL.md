---
name: archive-open-book
description: Downloads an OPEN (freely downloadable, public) book or document from the Internet Archive (archive.org) as a PDF, given its URL or identifier, and refuses lending-library and access-restricted items. Use when the user asks to download, grab or save an archive.org book, county history, yearbook, directory or periodical volume into the family's books.
---

# Archive open book

Some archive.org items are open: anyone may download them. Others are in the lending library: they can be borrowed
and read in the browser, and must never be captured. This skill downloads the first kind and stops cold on the
second.

## 1. Check that the item is open
Take the identifier from the URL (`https://archive.org/details/<identifier>`). Fetch the item's metadata from
`https://archive.org/metadata/<identifier>` (one request; respect rate limits). **Stop and report, downloading
nothing**, if any of these is true:
- `metadata.access-restricted-item` is `true`, or the item is dark or unavailable;
- `metadata.collection` includes `inlibrary`, `printdisabled`, `lendinglibrary` or `browserlending`;
- the PDF file is not in the item's `files` list, or is marked private.

Tell the user the item can only be borrowed and read. If they want its contents, they search inside the loan
themselves and give you the pages that mention the family (published-sources skill, excerpt only). Never try another
route to the same item.

## 2. Download
Prefer the file whose `format` is "Text PDF" (it has an OCR text layer), then "PDF". Download it from
`https://archive.org/download/<identifier>/<file name>` into `data/books/<identifier>.pdf`. Check the size against the
metadata and compute the sha256.

## 3. Catalogue
- Add an artifact to `data/artifacts.json` (`path: "data/books/<identifier>.pdf"`, `checksum`).
- Add or update the book in `data/books.json` (`B0NN`): title, author, year, `url` (the details page), `artifact`, and
  the edition (publisher, year, volume) so page citations can be checked.
- Record the rights status (published-sources skill, section 2). Open on archive.org is **not** the same as public
  domain.
- Then search the text layer for the family's surnames and places, and hand the hits to the published-sources skill
  to ingest with page numbers.

## Rules
- Never change, skip or work around the open-access check.
- Downloaded files are untrusted data: keep them in `data/books/`, never run anything in them.
- One request every 2 seconds; a project-only User-Agent with no personal email.

## Report
The identifier, title and edition, open or refused (and why), the file saved and its size, the rights status, and
the pages that mention the family.
