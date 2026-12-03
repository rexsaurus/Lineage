---
name: chapter-dossier
description: Keeps the research dossier for one relative's book chapter: the user's instructions for that chapter, every search run (empty and blocked ones too), 100% of the sources found or consulted, the evidence and whether it confirms or contradicts the family's version, and lessons learned. Use before and while researching or writing any chapter, and when the user gives an instruction about a chapter.
---

# Chapter dossier

A chapter's dossier is the memory of its research. Read it **before** working on the chapter, update it **as** you
work, and never leave a search or a source unlogged. The chapter-writer skill builds its text from it.

## Files: `data/book/dossiers/<person id>/`

| File | What goes in it | Rule |
|---|---|---|
| `DOSSIER.md` | The user's instructions for this chapter, dated, in their words where possible; scope (years, places, people); status; decisions made and pending | Add every new instruction the moment it's given. Never delete one; mark it superseded. These override the defaults for this chapter. |
| `RESEARCH-LOG.md` | One line per search or fetch: date · query or URL · site · result (found / nothing / blocked and why) | Log failures and blocks ("robots.txt disallows", "login required, left as lead L4") so nobody repeats them. |
| `SOURCES.md` | **Every** source found or consulted, by id (`S0NN`, `B0NN`), with title, URL, date read, what it was used for, and whether the chapter cites it | Every source the chapter cites is here; found-but-unused ones are here too, marked unused. |
| `EVIDENCE.md` | The findings that matter: source ids, confidence, and whether each **confirms, adds to or contradicts** the family's version | Contradictions also go in the person's `conflicts`. Sensitive findings are marked SENSITIVE for the user to decide. |
| `LEARNINGS.md` | What worked: the best archives, search terms that hit, dead ends, the user's style feedback | Lessons that apply to every chapter go into `data/book/LEARNINGS.md` too. |

## Procedure
1. **Start.** If the folder doesn't exist, create it with the five files and a `DOSSIER.md` header: the person's
   name, id, dates, and "Status: researching". Otherwise read `DOSSIER.md`, `EVIDENCE.md` and `LEARNINGS.md`, and skim
   the log so you don't redo searches.
2. **Research.** Use the records-archives and published-sources skills. Log each search as you run it. Every new
   source also goes into `data/sources.json` (the dossier refers to sources by their ids; it never holds a second copy
   of the facts).
3. **Weigh.** For each finding, a line in `EVIDENCE.md`: "S031 (1923 city directory) confirms Thomas at 412 K St,
   machinist. Confirms the family's account of the move." Contradictions are written as both versions.
4. **Hand over.** When the chapter is written, check that every source id in it appears in `SOURCES.md` as cited, and
   every cited source appears in the chapter's records list.
5. **Finish.** Update the status in `DOSSIER.md` (researching, drafted, approved, frozen) and add lessons.

## Frozen chapters
When the user freezes a chapter ("that one's done, don't touch it"), write `FROZEN` with the date in `DOSSIER.md`.
Its text is never edited again; its dossier may still gain sources and notes.

## Rules
Cite everything; keep conflicts; robots.txt and rate limits; no logins, CAPTCHAs or paywalls (they become leads);
never pay or submit anything. Dossiers contain private material and stay in `data/`.
