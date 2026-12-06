---
id: AUT-0001
title: "Auto mode is a classifier behind your permission rules, and it may push to main"
summary: "Auto mode sends tool calls that permission rules don't settle to a classifier that blocks what it judges irreversible, destructive or external; deny rules run first, and by default it may push to the current repo's default branch."
status: unverified
evidence: E1
claim_type: feature-fact
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://code.claude.com/docs/en/auto-mode-config
    type: docs
    level: E1
    title: "Configure auto mode"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "By default in auto mode, Claude can push to the repository you're working in, including its default branch, without a prompt. It can also open pull requests there when your task asks for one."
  - url: https://ai.engineer/talks/vlfCjWuv4es-rethinking-claude-code-best-practices
    type: talk
    level: E1
    title: "Rethinking Claude Code Best Practices"
    author: "Lydia Hallie"
    affiliation: Anthropic
    accessed: 2026-12-06
    timestamp: "5:50"
  - url: https://code.claude.com/docs/en/best-practices
    type: docs
    level: E1
    title: "Best practices for Claude Code"
    affiliation: Anthropic
    accessed: 2026-12-06
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-03-06
volatility: high
tags: [auto-mode, permissions, classifier, autonomy, l1]
related: [PRM-0001, PRM-0002]
---

## Claim

Auto mode runs without routine permission prompts. It sends each tool call that the permission rules don't settle to a classifier, which blocks what it judges irreversible, destructive or aimed outside your environment. Deny rules are checked first and the classifier can't override them, and ask rules still prompt. By default it trusts only the working directory and the repo's configured remotes, so it may push to the current repo, including its default branch, without asking.

## Why it matters

Auto mode is how a task runs at L1 (`setups/autonomy/README.md`), and the playbook's choose-level rule depends on what it does and doesn't stop:

- It stops most dangerous commands, but not all of them, so must-never actions still need deny rules (PRM-0002).
- It may push to `main` by default. So the baseline keeps `git push` as an ask rule, and each project protects `main` with a branch rule a session can't bypass.

## How to apply

- Keep deny rules for what must never happen. They run before the classifier, and nothing in auto mode overrides them.
- Keep `Bash(git push *)` as an ask rule. It misses rewritten forms such as `git -C <dir> push`, so also protect `main` on GitHub.
- Describe your trusted infrastructure in plain English under `autoMode.environment`, in `~/.claude/settings.json`. Keep `"$defaults"` in every list. The classifier ignores `autoMode` in project settings, so a repo can't loosen it. `/auto-mode-setup` drafts the entries.
- Review blocked actions under `/permissions`, in the Recently blocked tab. Judge each by its command, not its description.
- Put boundaries in rules, not in conversation. A limit you only say, such as "don't push until I review", can be lost when the context is compacted.

## Evidence

- **Configure auto mode** (Anthropic docs, accessed 2026-12-06):
  - **Order of checks:**
    - The classifier is a second gate that runs after the permission system.
    - Deny rules block before it is consulted, and ask rules are evaluated before it, so they prompt.
    - Broad allow rules such as `Bash(*)` are dropped, but narrow ones still resolve first.
  - **What it trusts:**
    - By default, only the working directory and the repo's remotes.
    - It may push to the current repo, including its default branch, and open pull requests there.
    - It blocks some pushes, such as one containing a secret or a pull request to another repo.
  - **When the check fails:** with no usable verdict, the call is blocked.
  - **Configuration:**
    - `autoMode` is read from user settings, managed settings or `--settings`, never from project settings.
    - Allow entries from all scopes add together, so this isn't a hard policy boundary.
  - **Availability:** auto mode is available to all users on every provider.
- **Lydia Hallie, "Rethinking Claude Code Best Practices"** (Anthropic, accessed 2026-12-06):
  - She says auto mode became the default permission mode starting in August.
  - Around 5:50 she cites an Anthropic study from August 2026. Her slide gives the method as 1,053 paid testers, with one dangerous command swapped into each session. About 14% of people caught a clearly dangerous command, while auto mode blocked 89% of them. So about one in ten still went through, and guarantees have to come from the harness: deny rules.
  - The study is cited second-hand. It isn't named or linked, and no false-positive rate is given.
- **Best practices** (Anthropic docs, accessed 2026-12-06):
  - Interactive sessions start in auto mode.
  - The classifier can be wrong, so "never" rules belong in deny rules or hooks.
  - In interactive sessions, auto mode pauses and goes back to asking after three blocks in a row or twenty in total.
  - With `claude -p`, a block denies only that action, and repeated blocks don't pause the run.

## Caveats

- The 89% figure comes from one study, cited second-hand. Capture the study itself before relying on the number.
- A server-side classifier can apply rules that differ from the local defaults that `claude auto-mode defaults` prints.
- What auto mode does in unattended runs (`-p`, cloud sessions, scheduled tasks) is part of the M5–M6 research. This entry covers interactive use.

## History

- 2026-12-06: captured from "Configure auto mode", "Rethinking Claude Code Best Practices" and "Best practices for Claude Code" (unverified, E1).
