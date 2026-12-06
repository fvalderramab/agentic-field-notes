---
id: PRM-0003
title: "Keep secrets and personal data out of git, because pushed data can't be fully removed"
summary: "Once pushed, data stays reachable in clones, forks, cached commit views and pull request refs even after a history rewrite, so prevent commits of secrets and personal data rather than cleaning up afterwards."
status: unverified
evidence: E1
claim_type: practice
applies_to:
  - tool: generic
sources:
  - url: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository
    type: docs
    level: E1
    title: "Removing sensitive data from a repository"
    affiliation: GitHub
    accessed: 2026-12-06
    quote: "For these reasons, we only recommend rewriting repository history for data that can't be revoked or rotated, such as personal data or intellectual property."
  - url: https://ai.engineer/talks/vlfCjWuv4es-rethinking-claude-code-best-practices
    type: talk
    level: E1
    title: "Rethinking Claude Code Best Practices"
    author: "Lydia Hallie"
    affiliation: Anthropic
    accessed: 2026-12-06
    timestamp: "9:42"
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-06-04
volatility: medium
tags: [secrets, personal-data, git, gitignore, privacy]
related: [PRM-0001, PRM-0002]
---

## Claim

Data that has been pushed can't be fully taken back. After a history rewrite and force push, it can still be reached in other people's clones and forks, by commit hash in cached views on GitHub, and through pull requests that reference it. A leaked secret can be rotated, which makes the leak harmless. Personal data can't be rotated, so for it, keeping it out of git is the only protection that works.

## Why it matters

The pilot keeps a real profile, which is personal data. This justifies the baseline's `private-data` item: a gitignored `private/` folder, a check that fails if anything in it is tracked, and synthetic fixtures for tests. Keeping the data out of git has a second benefit. Cloud sessions start from a fresh clone, so data that was never committed never reaches them. That is why slices on synthetic data are the candidates for unattended runs.

## How to apply

- Add `private/` and `.env*` to `.gitignore`, and commit the `.gitignore`, so every clone is protected.
- Add a check that fails when `git ls-files private/` lists anything. It catches a `git add -f`.
- Stage files by name (`git add <file>`), not `git add .` or `git commit -a`. Review `git diff --cached` before committing.
- Optionally, run a secret scanner such as gitleaks in a pre-commit hook, and turn on GitHub push protection.
- If a secret leaks, rotate or revoke it first. Rewriting history is a last resort for data that can't be rotated.

## Evidence

- **Removing sensitive data from a repository** (GitHub Docs, accessed 2026-12-06):
  - **What survives a rewrite:**
    - After rewriting history and force-pushing, the commits may still be reachable in clones and forks, by hash in cached views, and through pull requests.
    - Removing them fully takes a GitHub Support request, and forks need their owners' cooperation.
    - You can't clean other people's clones, and a collaborator's `git pull` and `git push` from an old clone brings the data back.
  - **What to do instead:**
    - Rotate secrets first.
    - Rewrite history only for data that can't be rotated, such as personal data.
    - Prevent commits with `.gitignore`, a pre-commit secret scanner, staging files by name, reviewing staged changes, and push protection.
- **Lydia Hallie, "Rethinking Claude Code Best Practices"** (Anthropic, accessed 2026-12-06). Around 9:42 she notes that a cloud session gets a fresh copy of the repo, so files kept out of git, such as `.env`, SSH keys and the GitHub token, simply aren't there. API keys it needs can be added as network secrets that the model never sees. This entry paraphrases the auto-captioned transcript.

## Caveats

- **The GitHub page doesn't say "treat it as exposed."** It says the data "may still be accessible", and makes rotation the first step. This entry's "can't be fully removed" follows from the mechanisms it lists.
- **Out of git isn't the same as off the machine.** When a skill reads the profile to tailor a CV, its contents go to the model provider in the prompt. Where the profile may go is a decision for the pilot's alignment interview.
- **Availability:** push protection's availability depends on GitHub plan and repository visibility, which this page doesn't state.

## History

- 2026-12-06: captured from "Removing sensitive data from a repository" and "Rethinking Claude Code Best Practices" (unverified, E1).
