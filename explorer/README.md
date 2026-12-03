# Lineage Explorer: the setup console

**Use this prompt index to power up your genealogical research.**

A local console of nine sequential mega prompts that take you from a pile of family material to a researched,
published family record with Claude Code. Start it from the Lineage folder:

```bash
make explorer        # or: python3 explorer/serve.py
```

and open <http://localhost:8787>. It needs only Python 3 and runs only on your machine.

| Step | What it does |
|---|---|
| 1. Establish | Connects Google Cloud Console and Drive (walking you through it), and sets up a private folder structure and indexes. |
| 2. Scan and extract | Reads every file in your material folder, keeps the originals, and extracts your relatives and sources. |
| 3. Family tree | The full genealogy, each link backed by a source. |
| 4. Familypedia | A Wikipedia-style page for every relative. |
| 5. Photos | Every photo gathered, labelled and put into albums. |
| 6. Weekly update | A weekly family newsletter, on a schedule, with subscribers. |
| 7. The book | A chapter per relative, assembled into a book. |
| 8. Outreach | Each relative's missing records, and drafted requests to the archives that hold them. |
| 9. Deploy | Your family's site on Vercel, on your own domain. |

Click a prompt to copy it, paste it into Claude Code in this folder, and tick the step when Claude is done. **Edit**
changes a prompt in place, and **+ Add your own prompt** keeps your own giga prompts with a step; both are saved in
`explorer/prompts/custom.json` on your machine. Results go to `explorer/data/` (gitignored), in the formats in
[docs/SCHEMA.md](docs/SCHEMA.md), and the console's Relatives, Sources and Photos tabs show them.

**Skills.** Fifteen Claude Code skills (interview transcriber, document ingest, timeline, records and archives,
published sources, archive open book, photo labeler, Familypedia, chapter dossier, chapter writer, book builder, memoir
style guide, agentic outreach, inbox ingest and Lineage sync) live in `explorer/.claude/skills/<name>/SKILL.md`, indexed
for the console in `prompts/skills.json`. Claude Code started in `explorer/` loads them on its own, and `/familypedia`
and the rest run them directly. The **Skills** tab has **Use skill** (copies a ready-made request), **Run now** (starts
`claude -p <request> --permission-mode acceptEdits` in `explorer/`, streams the log from `data/runs/`, with Stop; needs
the `claude` CLI), **Show skill**, **Edit** (writes the real `SKILL.md`; **Reset to original** restores it from git) and
**+ New skill**.

**Connections.** The **Connections** tab (`prompts/connections.json`) covers Google Cloud, Drive, Gmail, Google Photos,
GitHub, Vercel and the Claude Code CLI: which steps need each, the console pages, a connect prompt, and a status that only
checks that a sign-in exists (tokens stay in `~/.config/lineage-explorer/`, never returned or printed). Every `/api/`
request needs the page's per-process token, and POSTs a localhost Origin and a JSON body.

A standalone copy lives at [Verafyai/lineage-explorer](https://github.com/Verafyai/lineage-explorer); this folder is
the source.
