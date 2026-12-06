---
id: SKL-0001
title: "Put workflows you start yourself in a project skill with disable-model-invocation"
summary: "A committed .claude/skills/<name>/SKILL.md with disable-model-invocation: true runs only when the user types /name; Claude Code blocks Claude from starting it and drops its description from context."
status: unverified
evidence: E1
claim_type: feature-fact
applies_to:
  - tool: claude-code
    versions: ">=2.1.337"
sources:
  - url: https://code.claude.com/docs/en/skills
    type: docs
    level: E1
    title: "Extend Claude with skills"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "Use this for workflows with side effects or that you want to control timing, like `/commit`, `/deploy`, or `/send-slack-message`. You don't want Claude deciding to deploy because your code looks ready."
  - url: https://code.claude.com/docs/en/best-practices
    type: docs
    level: E1
    title: "Best practices for Claude Code"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "For a workflow with side effects, like actually cutting that release, add `disable-model-invocation: true`."
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-03-06
volatility: high
tags: [skills, slash-commands, frontmatter, workflows]
related: [WFL-0001]
---

## Claim

A skill is a `SKILL.md` file in `.claude/skills/<name>/`, and committing the folder shares it with everyone who works in the repo. By default, both you and Claude can start any skill. With `disable-model-invocation: true` in its frontmatter, only you can, by typing `/name`. Claude Code blocks Claude's own attempts, unless your message contains `/name` as a separate word. The skill's description also leaves Claude's context.

## Why it matters

Some workflows should start only when you decide: an alignment interview, splitting a PRD into slices, applying the setup to a repo, capturing a source. If Claude could start them on its own, it might begin an interview mid-task, or write files into another repo because the moment looked right. This justifies how the baseline's `align` and `slice` skills, and this repo's `/capture` and `/bootstrap`, are written. A skill's body also loads only when used, which keeps procedures out of CLAUDE.md (CTX-0001).

## How to apply

```markdown
---
name: align
description: Interview the user until the goal is clear, then write the PRD. Use when starting a project or a large feature.
argument-hint: "[topic]"
disable-model-invocation: true
---

Interview me about $ARGUMENTS ...
```

- Put the main use case first in `description`, which the skill listing cuts at 1,536 characters.
- Keep the body short, under 500 lines, and state what to do rather than why. Move reference material into files next to SKILL.md and link them.
- Write guidance as standing instructions ("run the tests after every edit"), because the skill isn't re-read on later turns.

## Evidence

- **Extend Claude with skills** (Anthropic, accessed 2026-12-06):
  - Project skills live in `.claude/skills/<name>/SKILL.md` and load in that repo's sessions.
  - `disable-model-invocation: true` stops Claude loading the skill on its own, and Claude Code blocks the call unless the user's message names it.
  - The flag removes the description from context.
  - The docs recommend it for workflows with side effects or whose timing you want to control.
  - Custom commands have merged into skills, and Claude can now start a `.claude/commands/` file unless it sets the flag.
  - The body loads only when the skill is used. Keep it concise and under 500 lines.
- **Best-practices docs** (Anthropic, accessed 2026-12-06). Team procedures belong in skills rather than CLAUDE.md, and a workflow with side effects should set `disable-model-invocation: true`.

## Caveats

- **`user-invocable: false`** does the opposite: it hides the skill from you but still lets Claude start it.
- **Typos:** a misspelled frontmatter field is ignored without an error. Run `claude plugin validate .claude/skills` to catch broken frontmatter.
- **Testing:** a skill triggering doesn't show it works. The docs say to measure separately whether it triggers on the right prompts and whether its output is right, in a fresh session, because the context left over from writing the skill hides gaps. That applies when testing the `align` and `slice` skills.
- **Unattended runs:** a project skill's `allowed-tools` applies even in a `claude -p` run in a folder you never trusted. Review it before running unattended.

## History

- 2026-12-06: captured from "Extend Claude with skills" and "Best practices for Claude Code" (unverified, E1).
