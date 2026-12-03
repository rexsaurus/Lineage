---
name: photo-labeler
description: Gathers the family's photographs, removes duplicates by checksum and by near-identical image, and labels each with who is in it, where and when, with the evidence and confidence for every identification, then organises them into albums and sets portraits. Use when the user adds photos, asks who is in a picture, wants albums made, or wants the gallery tidied.
---

# Photo labeler

A photograph is only useful to the next generation if someone wrote down who is in it, and why we think so. Every
identification here carries its evidence.

## 1. Gather
Find every image in the folders the user names and in `data/artifacts.json` (`jpg`, `jpeg`, `png`, `tif`, `tiff`,
`heic`, `webp`, and photographs embedded in PDFs or documents). For each:
- sha256 the original. An identical checksum is a duplicate: skip it and note where the copy was.
- Copy the original to `data/artifacts/` (artifact row) and make a web copy, long edge about 1600 px, in
  `data/photos/<sha256>.jpg`. Never edit, crop, colourise, upscale or "restore" the original. A copy that needs
  restoration gets `needs_restoration: true`.
- **Near-duplicates** (the same print scanned twice, a crop, a recolour): compare small greyscale thumbnails. Keep the
  best scan as the photo and list the others in its `variants` with their artifact ids.

## 2. Label
For each photo in `data/photos.json` (`P0NN`):
- `caption`: plain and short ("Thomas Ashby in uniform, about 1918").
- `people`: one entry per identified person, `{"person": "thomas-ashby", "confidence": "confirmed|probable|family
  story", "why": "Named on the back in his wife's hand."}`. The evidence comes from writing on the photo or its back,
  the album page, the user or a relative telling you, or a match against a confirmed portrait (say which, and treat a
  face match alone as `probable` at best). Unknown people stay unknown; never guess a name.
- `date`: from writing, the photographer's studio mark, the mount, clothing or the people's ages. Say "about" and give
  the basis in `date_basis`.
- `place`, `kind` (portrait, group, wedding, military, house, document, other), `artifact`, `path`.
- Transcribe any writing on the photo or its back into `back_text`, exactly.

## 3. Albums and portraits
- `albums` in `data/photos.json`: one album per relative with their photos, plus albums for events and places
  ("The 1952 reunion", "Mapleton farm"). A photo may be in several.
- Set each relative's `portrait` in `data/relatives.json` to the best confirmed solo photo. If none is confirmed,
  leave it empty rather than guessing.
- Add the photo's source (if it has one, `type: "photo"`) and link people both ways.

## 4. Ask
Make `data/photos-to-identify.md`: the photos with unknown or probable people, each with what is known, for the user
to show relatives. Their answers come back as `confirmed` with the person who said so in `why`.

## Rules
- Photos of living people are private. They never go into anything shareable without the user's say-so.
- An AI-generated or artist's image is never mixed with photographs: if one exists, it has `kind: "illustration"` and
  says so in its caption.

## Report
Photos found, duplicates and near-duplicates merged, labelled, still unknown, albums made, portraits set, and the list
for the family to identify. Show three labelled photos before labelling a large batch.
