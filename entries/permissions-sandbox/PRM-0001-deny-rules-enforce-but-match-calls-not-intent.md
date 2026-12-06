---
id: PRM-0001
title: "Deny rules hold in every mode, but match tool calls, not intent"
summary: "Claude Code enforces deny rules in every permission mode, and a deny at any settings scope wins, but rules match the call Claude makes, so they aren't a security boundary; the sandbox adds OS-level limits for shell commands."
status: unverified
evidence: E1
claim_type: feature-fact
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://code.claude.com/docs/en/permissions
    type: docs
    level: E1
    title: "Configure permissions"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "It doesn't match the same program invoked in a different form, so a deny or ask rule covers the invocation Claude usually produces and isn't a security boundary around the program."
  - url: https://code.claude.com/docs/en/best-practices
    type: docs
    level: E1
    title: "Best practices for Claude Code"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "If something has to happen every time, make it a hook, a deny rule, or a managed setting. `CLAUDE.md` is for guidelines, and Claude is allowed to decide a guideline doesn't apply."
  - url: https://ai.engineer/talks/vlfCjWuv4es-rethinking-claude-code-best-practices
    type: talk
    level: E1
    title: "Rethinking Claude Code Best Practices"
    author: "Lydia Hallie"
    affiliation: Anthropic
    accessed: 2026-12-06
    timestamp: "8:21"
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-03-06
volatility: high
tags: [permissions, deny-rules, guardrails, sandbox]
related: [CTX-0001, HKS-0002, PRM-0002, AUT-0001]
---

## Claim

Claude Code, not the model, enforces permission rules. It checks deny, then ask, then allow. A deny at any settings scope can't be allowed elsewhere, and deny rules hold in every permission mode, including auto and `bypassPermissions`. But rules match the tool call Claude makes, not what it intends. A Bash rule matches the command text, so it misses the same program run another way. A Read deny misses a script that opens the file itself. The sandbox adds limits that the operating system enforces, but only for shell commands and the processes they start.

## Why it matters

The baseline's `guardrails` item uses deny and ask rules for actions that are hard to undo: reading `.env` files, force pushes, merges, label commands, and pushing without asking. They reliably stop the commands Claude usually produces, in any mode. They don't stop a determined workaround, so the real backstops sit elsewhere: branch protection on `main`, the CI human gate, and keeping secrets out of reach. Instructions in CLAUDE.md enforce nothing.

## How to apply

```json
{
  "permissions": {
    "deny": ["Read(./.env)", "Read(./.env.*)", "Bash(git push *--force*)", "Bash(gh pr merge *)"],
    "ask": ["Bash(git push *)"]
  }
}
```

- Put the `*` after the subcommand: `Bash(git log *)` allows only `git log`, while `Bash(git *)` allows every git command.
- In Read and Edit paths, a single leading `/` anchors to the settings file's location, not the filesystem root. Use `./` for the project, or `//` for an absolute path.
- A `.claudeignore` file has no effect. Move its entries into Read deny rules.
- Keep the set small. The best-practices page warns that every rule sometimes fires when it shouldn't, and that by around forty rules most are probably preferences.

## Evidence

- **Configure permissions** (Anthropic, accessed 2026-12-06):
  - **Precedence:**
    - Rules are evaluated deny, then ask, then allow, and the first match decides.
    - An allow can't carve an exception out of a deny.
    - Rules from every scope combine, and a deny at any level wins.
    - A PreToolUse hook returning "allow" doesn't override deny or ask rules.
  - **What rules match:**
    - Bash rules match command text only and miss `/bin/rm`, `sh -c '…'` or `git -C . push`.
    - Wrappers such as `timeout` and `nohup` are stripped before matching, but runners such as `npx` and `docker exec` are not.
    - Every subcommand of a compound command must be allowed, while a deny matches any subcommand.
    - Read and Edit denies cover the built-in file tools, redirect targets and recognized file commands such as `cat` and `head`. They miss commands that don't name the file, and scripts that open files themselves.
  - **Enforcement:** for limits that don't depend on command text, the docs point to the sandbox, with the unsandboxed retry turned off.
- **Best-practices docs** (Anthropic, accessed 2026-12-06):
  - Rules that must hold every time belong in hooks, deny rules or managed settings, and CLAUDE.md is for guidelines.
  - Deny rules hold in every mode, including auto and `bypassPermissions`.
  - Rules match tool calls, not intent.
  - The sandbox works on macOS, Linux and WSL2, and picks up Read deny and `WebFetch(domain:…)` rules.

- **Lydia Hallie, "Rethinking Claude Code Best Practices"** (Anthropic, accessed 2026-12-06):
  - Around 7:55–9:09, she explains that permissions decide whether a call runs, but can't limit what it reaches once running. An approved `npm test` can run a compromised dependency that reads `.env`.
  - With the sandbox on, a Read deny rule is passed to the operating system, which refuses the read, and unapproved hosts are unreachable.
  - By default the sandbox can still read most of the machine, so SSH keys need their own rule.
  - The sandbox covers only shell commands and what they start. Claude's own file tools, MCP servers and hooks run outside it.

  This entry paraphrases the auto-captioned transcript.

## Caveats

- **Trust:** in a committed `.claude/settings.json`, deny and ask rules apply at once, but allow rules wait for each person's workspace-trust dialog. In a `claude -p` run in a folder that was never trusted, project allow rules are ignored.
- **Choosing rules:** these docs give no rule for choosing what to deny. PRM-0002 gives one: by whether you could undo the action.
- **The sandbox's reach:** it is the OS-level layer for shell commands only. It doesn't cover Claude's own file tools, MCP servers or hooks.
- **Mods:** with no managed settings and no Team or Enterprise login, an installed mod that handles `tool.check` can approve some calls that a deny rule refuses.

## History

- 2026-12-06: captured from "Configure permissions" and "Best practices for Claude Code" (unverified, E1).
- 2026-12-06: added Lydia Hallie's talk as a source, and narrowed what the sandbox covers (unverified, E1).
