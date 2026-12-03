# Data files

Claude writes these into `data/`, which is gitignored and private: your family material never goes to GitHub. The
console reads them. Unknown fields are kept and ignored, so you can add your own. Dates are `YYYY`, `YYYY-MM` or
`YYYY-MM-DD`. Paths are relative to the repo or absolute.

```
data/
  index.json            the data index: what exists, counts, Drive links
  relatives.json        the relatives index
  sources.json          the sources tree
  artifacts.json        original files we hold   (files in data/artifacts/)
  photos.json           the photo gallery        (files in data/photos/)
  books.json            books and long documents (files in data/books/)
  tree.json             the family tree (Step 3)
  transcriptions/       <source id>.md
  familypedia/          <person id>.md (Step 4)
  updates/              <year>-W<week>.md, subscribers.json (Step 6)
  book/                 chapters and the PDF (Step 7)
  outreach/requests.json  requests to archives (Step 8)
  leads/                <person id>.json and .md (Step 8)
  exports/family.ged
  timeline.json         dated events, with how each date was worked out (timeline-organizer skill)
  book/dossiers/        <person id>/ research memory per chapter (chapter-dossier skill)
  book/chapters/        NN-<person id>.md (chapter-writer skill)
  outreach/replies/     R<n>-<date>.md, the replies as they arrive (inbox-ingest skill)
  runs/                 logs of the console's Run now buttons
```

## index.json

```json
{
  "family": "Ashby",
  "updated": "2026-12-03T10:00:00Z",
  "drive": {"folder_id": "…", "folder_url": "https://drive.google.com/drive/folders/…",
            "subfolders": {"Artifacts": "…", "Photos": "…", "Books": "…", "Indexes": "…"}},
  "files": {"relatives": "data/relatives.json", "sources": "data/sources.json", "artifacts": "data/artifacts.json",
            "photos": "data/photos.json", "books": "data/books.json", "tree": "data/tree.json"},
  "counts": {"relatives": 0, "sources": 0, "artifacts": 0, "photos": 0, "books": 0},
  "material_folders": ["~/Desktop/Family archive"]
}
```

## relatives.json

```json
{
  "people": [
    {
      "id": "thomas-ashby",
      "name": "Thomas Hartwell Ashby",
      "aka": ["Thomas Hartwell Ashby"],
      "relation": "great-grandfather",
      "branch": "Ashby",
      "living": false,
      "born": {"date": "1900-03-20", "place": "Mapleton, Perth County, Ontario"},
      "died": {"date": "1972-09", "place": "Sacramento, California"},
      "parents": [], "spouses": ["mary-ellen-doyle"], "children": ["william-ashby"], "siblings": [],
      "portrait": "P004",
      "summary": "One or two sentences.",
      "facts": [{"fact": "Born", "date": "1900-03-20", "place": "Mapleton, Ontario", "source": "S001", "confidence": "confirmed"}],
      "sources": ["S001"],
      "conflicts": ["Birth year 1899 in the 1920 census (S014) vs 1900 (S001)."]
    }
  ]
}
```

`confidence` is confirmed, probable or family story. `portrait` is a photo id from photos.json.

## sources.json (the sources tree)

```json
{
  "tree": [
    {"branch": "Ashby", "people": [{"person": "thomas-ashby", "types": {"certificate": ["S001"], "census": ["S014"]}}]}
  ],
  "sources": [
    {"id": "S001", "title": "Birth registration, Thomas Ashby, 1900", "type": "certificate", "date": "1900-03-20",
     "people": ["thomas-ashby"], "places": ["Mapleton, Perth County, Ontario"], "labels": ["vital record"],
     "summary": "Provincial birth register entry no. 012345.", "artifact": "A001",
     "transcription": "data/transcriptions/S001.md", "url": ""}
  ]
}
```

`type` is one of: certificate, census, military, newspaper, church, court, immigration, school, letter, photo, book,
note, tree-export, web, other.

## artifacts.json

```json
{"artifacts": [
  {"id": "A001", "name": "birth-1900.pdf", "original_path": "~/Desktop/Family archive/Thomas/birth-1900.pdf",
   "path": "data/artifacts/3f9a….pdf", "drive_url": "https://drive.google.com/file/d/…", "type": "pdf",
   "size": 482113, "checksum": "sha256:3f9a…", "sources": ["S001"]}
]}
```

## photos.json

```json
{"albums": [{"name": "Thomas Ashby", "photos": ["P004"]}],
 "photos": [
  {"id": "P004", "artifact": "A017", "path": "data/photos/3c1d….jpg", "drive_url": "…",
   "caption": "Thomas Ashby in uniform, about 1918", "kind": "portrait", "date": "c. 1918", "place": "",
   "people": [{"person": "thomas-ashby", "confidence": "probable", "why": "Named on the back in his wife's hand."}],
   "needs_restoration": false}
 ]}
```

## books.json

```json
{"books": [
  {"id": "B001", "title": "History of the County", "author": "…", "year": 1906, "artifact": "A040", "url": "https://archive.org/details/…",
   "mentions": [{"person": "thomas-ashby", "pages": "212–213", "note": "Lists the family farm."}]}
]}
```

## tree.json

```json
{"root": "you",
 "generations": [["you"], ["your-father", "your-mother"], ["william-ashby", "…"]],
 "links": [{"parent": "thomas-ashby", "child": "william-ashby", "sources": ["S020"], "confidence": "confirmed"}]}
```

## leads/&lt;person id&gt;.json

```json
{"person": "thomas-ashby", "depth": 1, "leads": [
  {"id": "L1", "category": "church", "title": "St. Mary's, Mapleton: 1921 marriage register",
   "where": "Diocese of London Archives", "url": "https://…", "how": "email", "cost": "",
   "confidence": "probable", "status": "open", "next_action": "Email the archivist for the entry of 4 Oct 1921."}
]}
```

`how` is online, email, visit, order, login or phone. `status` is open, requested, done or dead.

## outreach/requests.json

```json
{"requests": [
  {"id": "R1", "institution": "County Archives", "contact": "archives@…", "person": "thomas-ashby",
   "records": ["1921 marriage licence"], "draft": "data/outreach/R1.md", "status": "draft",
   "sent": "", "follow_up": "", "notes": ""}
]}
```

`status` is draft, approved, sent, answered, dormant or closed.

## timeline.json

```json
{"events": [
  {"id": "E001", "date": "1923", "date_display": "about 1923", "precision": "derived",
   "date_basis": "age 23 in S014 [00:12:40] + born 1900 (S001)", "event": "Thomas Ashby moves to Sacramento.",
   "people": ["thomas-ashby"], "place": "Sacramento, California", "sources": ["S014", "S001"],
   "confidence": "probable", "conflicts": ""}
]}
```

`precision` is exact, year, approx, decade, derived or unknown. Event ids never change.
