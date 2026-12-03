---
name: agentic-outreach
description: For one relative, locates every source already held, works out which salient records are still missing, finds the archives, offices and societies that hold them, and drafts a specific, polite request to each, showing every email to the user before anything is sent. Sets up a Gmail MCP server first if there is no Google connection. Use when the user asks to contact archives, request records, or "find what's missing" for a relative.
---

# Agentic outreach

Archivists answer specific, courteous, well-researched requests. This skill turns a relative's gaps into exactly those
requests, and nothing leaves the user's account until they approve the exact list.

## 0. A way to draft mail
Check for a Google connection: a Gmail MCP server in this Claude Code session, or an OAuth token in
`~/.config/lineage-explorer/`. If there is none, set one up with the user, one screen at a time: enable the Gmail API on
their Google Cloud project, create (or reuse) a Desktop OAuth client, and add a Gmail MCP server to Claude Code with
the client file kept in `~/.config/lineage-explorer/` (permissions 600). Ask for the narrowest scope that can create
drafts. Never print or commit a token. If the user prefers, skip mail entirely and write the drafts to files.

## 1. What we already hold
Read the relative in `data/relatives.json`, their sources, their leads (`data/leads/<person id>.json`) and their
requests in `data/outreach/requests.json`. Don't ask an archive for something already held or already requested.

## 2. What's missing
Run the records-archives skill for the person if their leads are stale or empty. Pick the salient gaps: birth,
marriage and death records, church registers, census entries, newspaper notices, ship and immigration records,
military service files, prison and court records, school records, and books.

## 3. Who holds it, and how to ask
For each gap, find the holder's own page for research requests: the right address or form, what they need from you,
fees, and turnaround. Prefer a free route. Note a fee or a form (the user pays or submits, never you).

## 4. Draft
One request per institution, covering every record they hold for this person. Write it to
`data/outreach/R<n>.md` and add `{"id": "R<n>", "institution", "contact", "person", "records", "draft", "status":
"draft"}` to `data/outreach/requests.json`. Each draft:
- a clear subject ("Research request: 1921 marriage register entry, Thomas Ashby and Mary Ellen Doyle");
- who the user is, in one line, and why they're asking (family history);
- exactly what's wanted, with every identifying detail already known and cited (names, dates, places, register or
  file numbers);
- an offer to pay the institution's normal fee, and thanks;
- the user's name only: no living relatives' details beyond what the request needs.

## 5. Show, then send
Show the user every draft, together, as a numbered list. **Send nothing until they approve the exact list.** On
approval, create the messages as Gmail drafts (or send, only if the user says send), set `status` to `approved` or
`sent` with the date, and set a `follow_up` date three to four weeks out.

## Rules
Never pay, order, submit a web form, create an account or sign anything. Obey robots.txt and rate limits when
researching holders. No logins, CAPTCHAs or paywalls. Credentials stay outside the repo.

## Report
Sources held, gaps found, institutions, the drafts (with paths), what was approved and sent, and follow-up dates.
