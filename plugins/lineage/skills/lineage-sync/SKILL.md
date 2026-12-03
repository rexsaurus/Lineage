---
name: lineage-sync
description: Keeps every view of a Lineage project (stories and chapter PDFs, the book edition, Familypedia, the photo archive, the family site, R2, Drive and git) in step with the project's data after ANY change to chapters, photos, portraits, transcripts, facts, sources or archive replies. Use it whenever project data or images change, before telling the owner something is done, or when they say "sync", "update everything", "publish", "push", or ask why the book, the site, Drive or the dashboard are out of step.
---

# Lineage sync: one body of data, many views

A Lineage project has **one** body of data. Everything a reader sees is a view built from it. Edit the data; rebuild
the views; never edit a view.

## The data (edit only here)
- Recordings and transcripts: `audio/` (never modified) and `transcript/`.
- Facts and research: `facts/`, `dossiers/<chapter>/` (SOURCES.csv, EVIDENCE.md, RESEARCH-LOG.md), `data/`.
- Stories: `chapters/*.typ`. Every chapter ends with its THE RECORDS list (chapter-dossier skill).
- Images: `photos/`, `records/**/plates/`, generated illustrations (catalogue: `data/image_catalog.csv`,
  image-manager skill).
- Portraits: one image for each main person and each story. A generated image is allowed, and is marked as an
  illustration everywhere it appears. Don't leave a main person or a story without one.
- Editions and release notes: the project's `VERSION` and `CHANGELOG.md`.

## The views (never edit these by hand)

| View | Rebuilt by |
|---|---|
| One PDF per story | `make chapter-pdfs PROJECT=… [ONLY=<text>]` |
| The book edition (versioned, compressed) | `make edition PROJECT=… [BUMP=1]` |
| Dashboard: Stories, Photos, Familypedia, Genealogy, Timeline | the dashboard reads the data directly; reload it |
| Images and PDFs on Cloudflare R2 | `make r2-sync PROJECT=… [DRY=1]` |
| Drive backup of images and records | `python3 $LINEAGE/plugins/lineage/scripts/image_manager.py catalog`, then `… drive-sync` |
| Daily posts and the weekly digest | `make posts PROJECT=…` (privacy filter; the macros in `macros/lineage-macros.md`) |
| The family site: release notes, `/changelog/`, SEO pages | `make updates`, `make changelog`, `make seo` (`PROJECT=… SITE=…`), then the deploy in `docs/DEPLOY.md` |
| git | commit the data; built files stay out of git where the project ignores them |

## How to run
1. **After any change:** re-catalogue images if any changed, rebuild only the views the change touches (usually the
   changed stories' PDFs with `ONLY=`), and hand the owner the new files.
2. **When the owner says publish:** add the release-notes entry first, then the edition (`BUMP=1` only for a new
   edition), R2, the site build and the changelog. A production deploy needs the owner's go-ahead.
3. **Storage:** R2 and Drive skip files whose checksum already matches. An expired login is a "needs owner" item, with
   the exact command for the owner to run in their own terminal if the sandbox can't reach the token.
4. Don't rebuild the whole book or republish after every small edit. Rebuild what changed; publish when the owner
   asks or when many changes have collected.

## Rules that keep the views honest
- Fix a name, date or caption in the data, then sync. Never patch a built site, page or PDF.
- Generated images are illustrations, labelled so in captions, the portrait list and the Photos page.
- Archive replies and their attachments stay out of git (they go to the project's private storage).
- The public site never shows correspondence, private notes or living people's details (PRIVACY.md); every post
  passes the privacy filter.
- Report what each view did (rebuilt, unchanged, failed). A view that failed keeps its previous version.
