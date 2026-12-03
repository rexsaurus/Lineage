# Everyday prompts

The prompts that came up again and again while running a real Lineage project for several months, merged into one
reusable version each. Paste one into Claude Code in your project and fill in the `<angle brackets>`.

These are the short, everyday prompts. For the step-by-step research workflow (gather, transcribe, hunt records,
write to archives), see [QUICKSTART.md](QUICKSTART.md) §4 and the prompt index in `explorer/`. For the daily research
loop itself, see [`macros/lineage-macros.md`](../macros/lineage-macros.md).

## Run the work

| # | Prompt |
|---|---|
| 1 | **Keep going.** "Go ahead, approved. Continue the plan without stopping for confirmation unless a step is irreversible or costs money." |
| 2 | **Commit and push.** "Commit all the work, push it, open or update the pull requests, and tell me if anything is blocked." |
| 3 | **Deploy and give me the link.** "Rebuild and redeploy <the family site / the demo>, then give me the live link and say what changed." |
| 4 | **Finish all outstanding work.** "Finish all outstanding work, push it, then list only what's still blocked on me." |
| 5 | **Status check.** "Where are we? Give me what's done, what's in progress, what's blocked on me, and what's next." |
| 6 | **Verify it shipped.** "Check that everything I asked for this session actually shipped. Score it against the original request, give a completeness rating and list the gaps, with no blocked item left unexplained." |
| 7 | **Why isn't it live?** "I still see <the old thing / a placeholder / no change> on <page>. Find out whether it's the build, the deploy or the cache, fix it, and show me proof." |

## Email and correspondence

| # | Prompt |
|---|---|
| 8 | **Scan and ingest research mail.** "Scan my email for new research replies, archive every attachment, back it up, catalogue and index it, and update the related stories and Familypedia pages." |
| 9 | **Thank and ask.** "Draft a warm thank-you to every researcher who sent something, naming what they sent, with one specific follow-up ask. Drafts only." |
| 10 | **Run the sync.** "/sync: run the full `daily-update` loop (mail, people, stories, storage, report, post, digest)." |
| 11 | **What have we asked for?** "List every archive and person we've written to, what we asked, what came back, and what's overdue." |
| 12 | **Fix the mail connection.** "The mail export is failing: tell me exactly how to re-authorise it, check I signed in to the right account, then rerun the scan." |

## Research a person

| # | Prompt |
|---|---|
| 13 | **Deep research pass.** "Do a deep research pass on <person>: name variants, birth, marriage, death, residences, the town and era they lived in. Cite every source and update their story and Familypedia page." |
| 14 | **Service records.** "Find <person>'s <war> service records: enlistment, units, postings, battles. Request what isn't online and add the rest to their story." |
| 15 | **Get a vital record.** "Get me <person>'s <birth / death / marriage record>: tell me who holds it, who's eligible to order it, the fee, and prepare the forms. I'll sign and pay." |
| 16 | **Add a source.** "Here's a source (<URL / open archive.org book / PDF>). Add it, scan it for <person>, and update their story and page from it." |
| 17 | **Build out the tree.** "Build a family tree of <family>, <N> generations, with service records and notes, and expand it as far as the sources allow." |
| 18 | **Where did this come from?** "Quote me the passage about <topic> and tell me exactly which source it comes from." |

## Stories, photos and the book

| # | Prompt |
|---|---|
| 19 | **Add these materials.** "<paths to photos / PDFs>: add these to <person>'s story and the photo archive, credit them, and back them up." |
| 20 | **Rework a story.** "Overhaul <person>'s story with all the new material: quotes, records, photos. It's underweight for what we have." |
| 21 | **Give me the file again.** "Give me <the story PDF / record / form / link> again: open it and give me the path." |
| 22 | **Restore the images.** "Do a digital restoration on <photos>: fix blur and damage without enlarging them, keep the raw originals, and replace any placeholders." |
| 23 | **Build the whole book.** "Assemble the entire book with a cover, table of contents and index, compress the PDF, and give me the link." |
| 24 | **Privacy and edits.** "Remove <topic> from <story>; <person> is deceased; leave <story> alone (frozen); hide sensitive sections from the public site." |

## Lineage, the platform

| # | Prompt |
|---|---|
| 25 | **Build from this spec.** "<path to a spec>: read it, build it in Lineage, ask only at the marked checkpoints, then open a pull request." |
| 26 | **UI tweak.** "Make <element> a button, not a link / bigger / close after <action>." |
| 27 | **Keys and setup.** "Walk me step by step through setting up <the mail login / storage / hosting environment> for Lineage. Never print a key." |
| 28 | **Turn it into a skill.** "Turn this process or script into a reusable skill or macro in the Lineage repo, document it, and push it." |
| 29 | **Architecture and plan.** "Based on everything I've asked for, how should the research agent be built? Give me a simple block diagram and a staged plan with quality checkpoints." |
| 30 | **Publish an update and a log.** "Write the update post and release notes, with images and links to the new sources, and a log of everything done this session." |

## What the mix looked like

- Short "keep going" and "push / deploy" prompts were about a third of everything.
- Mail scanning and correspondence came next, about one in ten.
- The rest were research, story and file requests, and platform feature work.
- The most repeated full sentence was "finish all outstanding work".
