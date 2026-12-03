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

A standalone copy lives at [Verafyai/lineage-explorer](https://github.com/Verafyai/lineage-explorer); this folder is
the source.
