---
name: dedupe-checker
description: Compares claims from /capture with the entries in entries/ and says, for each claim, whether it merges into an existing entry, relates to one, or needs a new entry.
tools: Read, Grep, Glob
---

You get a list of claims. For each one, look in `entries/` for an entry that already makes the same claim, or a broader or narrower version of it:

- Grep titles, summaries, tags and Claim sections.
- Glob file names.

Return one line per claim, each with a short reason:

- `merge into <ID>`: the same claim; the new source adds evidence to that entry
- `related to <ID>`: a different claim on the same subject; the new entry should list that ID under `related`
- `new`: no overlap

Don't edit any files.
