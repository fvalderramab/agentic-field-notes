---
id: PRM-0002
title: "Choose what to deny by whether you could undo it"
summary: "Leave reversible actions, such as code edits git can revert, to the model, and give a deny or ask rule only to irreversible ones: deleting for good, exposing a secret, or sending something outside."
status: unverified
evidence: E1
claim_type: practice
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://ai.engineer/talks/vlfCjWuv4es-rethinking-claude-code-best-practices
    type: talk
    level: E1
    title: "Rethinking Claude Code Best Practices"
    author: "Lydia Hallie"
    affiliation: Anthropic
    accessed: 2026-12-06
    timestamp: "6:31"
  - url: https://code.claude.com/docs/en/auto-mode-config
    type: docs
    level: E1
    title: "Configure auto mode"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "Auto mode lets Claude Code run without routine permission prompts by routing tool calls through a classifier that blocks what it judges irreversible, destructive, or aimed outside your environment."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [permissions, deny-rules, guardrails, reversibility]
related: [PRM-0001, AUT-0001]
---

## Claim

Before writing a permission rule, ask whether you could take the action back if Claude got it wrong once. Leave reversible actions to the model: code edits, and anything git can revert. Give a deny or ask rule to the irreversible ones:

- deleting something for good, including throwing away uncommitted changes
- exposing a secret, such as reading a key into the transcript
- sending something outside the project

## Why it matters

This is the selection rule for the baseline's `guardrails` item. It keeps the rule set small, which matters because every rule sometimes fires wrongly and needs upkeep (PRM-0001). It also puts rules where they're needed most. With auto mode as the default, the classifier judges the middle ground, and rules are for what must never happen.

## How to apply

| Action | Can you undo it? | Rule |
| --- | --- | --- |
| Edit code, then commit | Yes, with git | None |
| `git reset --hard`, `git checkout -- .`, `git clean -fd` | No: uncommitted work is gone | Deny |
| Read `.env` or `~/.ssh/**` | No: the secret is in the transcript | Deny `Read(...)` |
| `git push --force` | No: it overwrites the remote | Deny |
| `git push` | Partly: others may already have pulled | Ask |
| Merge a pull request, apply a label | It changes what others rely on | Deny where a person must approve |

## Evidence

- **Lydia Hallie, "Rethinking Claude Code Best Practices"** (Anthropic Claude Code team, AI Engineer talk page, accessed 2026-12-06):
  - Around 6:31–6:56, she reduces the choice to whether you could take the action back.
  - Code edits can be reverted, so she leaves them to the model.
  - Throwing away uncommitted changes, or reading a key into the transcript, should be rules. Her slide adds "deletes something for good", "exposes a secret" and "sends something outside".
  - She shows deny rules for `Bash(git reset --hard *)` and `Read(./.env)`.

  This is her heuristic, offered without data. The page's transcript is auto-captioned, so this entry paraphrases it.
- **Configure auto mode** (Anthropic docs, accessed 2026-12-06). The auto-mode classifier blocks what it judges irreversible, destructive or aimed outside your environment: the same criterion, applied by the model.

## Caveats

- **Rules catch only the usual form of a command** (PRM-0001), so "deny" means "stop the usual way of doing it".
- **What counts as reversible depends on your habits.** Git can't revert work that was never committed, so committing at each green step (WFL-0002) widens what's reversible.
- **Cloud sessions:** the machine there is disposable, but what leaves it isn't, such as a push or a message sent through a connector (Hallie, around 10:33).

## History

- 2026-12-06: captured from "Rethinking Claude Code Best Practices" and "Configure auto mode" (unverified, E1).
