---
name: interview-transcriber
description: Turns a recorded family interview (audio or video, or an existing rough transcript) into a timestamped, speaker-labelled transcript filed as a source, and pulls out every relative, date, place and record it mentions. Use when the user adds an interview recording, asks to transcribe a conversation with a relative, or wants an old transcript cleaned up and cited.
---

# Interview transcriber

An interview is the most valuable and the most fragile thing in a family archive: it is the only place a voice
survives, and every later chapter will cite it by timestamp. Transcribe once, carefully, and never change the
timestamps after anything cites them.

## Where things go

| What | Where |
|---|---|
| The recording, untouched | `data/artifacts/<sha256>.<ext>`, a row in `data/artifacts.json` (`A001…`) |
| The source record | a row in `data/sources.json`: `type: "other"`, `labels: ["interview"]`, `artifact`, `transcription` |
| The transcript | `data/transcriptions/<source id>.md` |
| People it mentions | `data/relatives.json` (new people and new facts, each citing the source) |

## Workflow

1. **Inventory.** Checksum the file (sha256), copy it into `data/artifacts/` and add the artifact row. Never edit,
   re-encode or trim the original; work on copies in a temporary folder.
2. **Transcribe.** Use whatever speech-to-text is available locally (for example `whisper` or `whisperx` if
   installed; ask before installing anything). Keep the initial prompt short: a few family surnames and place
   names, never a sentence. For recordings over an hour, work in chunks and stitch the timestamps back together.
3. **Speakers.** Label speakers by role first (`INTERVIEWER`, `SUBJECT`). Ask the user to confirm who each voice is
   before you put real names on them, and record who confirmed it.
4. **Render.** Write `data/transcriptions/S0NN.md`:
   ```markdown
   # Interview with Margaret Ashby, 14 March 2019 (S014)
   Recorded by: William Ashby · Length: 1:42:10 · Artifact: A022

   [00:12:40] MARGARET: My father, Thomas, came down from Mapleton in 1923...
   ```
   Timestamps `[HH:MM:SS]` at every speaker turn and at least every 60 seconds. Mark what can't be heard as
   `[inaudible 00:14:02]`, never a guess. Keep fillers out but keep hedges in ("I think it was '23").
5. **Extract.** Read the transcript and, for every relative mentioned, add or update their entry in
   `data/relatives.json`. Each fact gets `source: "S014"`, the timestamp in a `note`, and a confidence:
   - `confirmed` only if a record already in `sources.json` agrees;
   - `family story` for anything the speaker was told rather than saw, or calls "what they always said";
   - otherwise `probable`.
   A bare "yeah" to a leading question is never more than `family story`.
6. **Records mentioned.** Anything the speaker says exists or existed ("the Bible has all the names", "his discharge
   papers burned") becomes a lead in `data/leads/<person id>.json` (see the records-archives skill), lost items
   included.
7. **Update** `data/index.json` counts and report: length, speakers, people added or changed, conflicts with
   existing facts, records mentioned, and passages that were inaudible.

## Rules
- Never re-run transcription over a transcript that is already cited; correct individual lines by hand and note it.
- Never invent or tidy a quotation. If the words aren't on the recording, it's paraphrase.
- Keep conflicting tellings side by side (two dates for the same move are both kept, with both timestamps).
- Living people's details stay private; a transcript is never published as-is.
