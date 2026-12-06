---
id: WFL-0002
title: "Keep a progress file and commit each step, so a fresh session can pick up"
summary: "End each session by committing with a descriptive message and updating a progress file, and start each by reading them, so a session with no memory of the last one quickly understands where the work stands."
status: unverified
evidence: E1
claim_type: practice
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://www.anthropic.com/research/effective-harnesses-for-long-running-agents
    type: blog
    level: E1
    title: "Effective harnesses for long-running agents"
    author: "Justin Young"
    affiliation: Anthropic
    published: 2025-11-26
    accessed: 2026-12-06
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [progress, sessions, git, resume, long-running]
related: [WFL-0001, WFL-0003]
---

## Claim

Each new session starts with no memory of earlier ones. What carries the work across is a progress file plus a git history with descriptive commit messages. Each session ends by committing and updating the progress file, leaving code that could be merged. The next session starts by reading both before it touches anything.

## Why it matters

This justifies the baseline's `progress` item. My time on a project varies a lot, so any slice must be safe to stop anywhere, with its state written down. A session that ends mid-slice, from a usage limit, a closed laptop or a crash, costs nothing if the last commit and the progress note say where things stand. The post also reports that this saved each session from guessing what had happened and getting the app working again.

## How to apply

- Keep the progress note in the slice's own file, under "Where I stopped" and "Next step", so it travels with the repo.
- At the start of a session:
  1. Read the slice file's progress note.
  2. Run `git log --oneline -20`.
  3. Run the check command, to confirm the last session left things working.
- Before stopping:
  1. Commit with a message that says what changed.
  2. Update "Where I stopped" and "Next step".
  3. Leave the branch in a state the check passes, or say in the note why it doesn't.

## Evidence

- **Justin Young, "Effective harnesses for long-running agents"** (Anthropic, published 2025-11-26, accessed 2026-12-06). The post builds a harness on the Claude Agent SDK for work that spans many context windows:
  - The first session creates `claude-progress.txt`, an `init.sh` that starts the app, and an initial commit.
  - Every later session reads the progress file and the git log, runs a basic test, and works on one feature. It ends with a commit and a progress update.
  - The key to restarting in a fresh context was letting the agent see the state of the work quickly from the progress file and git history.
  - Committing with descriptive messages and writing progress summaries was the best way the team found to keep the code clean, and git let the agent revert bad changes.
  - Compaction alone didn't always pass clear enough instructions to the next session.

  These are internal experiments without numbers, with a model the post names only as "Opus 4.5".

## Caveats

- **This is about the Claude Agent SDK, not Claude Code.** Applying it to Claude Code sessions is an inference, though the mechanism, files and git, is the same.
- **Claude Code's own memory doesn't carry the state.** According to the memory docs, its auto memory stays on one machine, and `--resume` brings back one conversation. A committed note is what reaches a cloud session or another machine.
- **A progress note can go stale.** If it disagrees with the git log, trust the log and fix the note.

## History

- 2026-12-06: captured from "Effective harnesses for long-running agents" (unverified, E1).
