# Tips for using Claude Code well

Practical tips, each one or two lines, grouped by what you're doing. Every tip links to the entry behind it, which has the sources, the versions it was checked against, and the date to check it again. The level after each tip is the entry's evidence level, defined in the [README](README.md#evidence-levels).

So far the tips come from Anthropic's Claude Code docs. Talks by Anthropic engineers and practitioners are being added, so each tip can name more than one source.

Last reviewed: 2026-12-06, against Claude Code 2.1.337.

## Writing instructions (CLAUDE.md, AGENTS.md)

- **Write down only what Claude can't learn from the code:** the exact test and lint commands, places where the code misleads, decisions that aren't recorded, and anything you've corrected twice. Cut descriptions of layout and architecture. [CTX-0001](entries/context/CTX-0001-instructions-hold-only-what-the-repo-cant-tell.md) · E1 · Anthropic docs
- **Keep each file under 200 lines, in plain words.** IMPORTANT and ALL CAPS make current models over-apply a rule. After an upgrade, run `/doctor prompt-audit` to find instructions written for older models. [CTX-0001](entries/context/CTX-0001-instructions-hold-only-what-the-repo-cant-tell.md) · E1 · Anthropic docs
- **Keep AGENTS.md as the one shared file, and start CLAUDE.md with `@AGENTS.md`.** Without the import, adding any CLAUDE.md or CLAUDE.local.md quietly stops Claude from reading AGENTS.md. [CTX-0002](entries/context/CTX-0002-import-agents-md-from-claude-md.md) · E1 · Anthropic docs

## Planning

- **When the requirements are fuzzy, have Claude interview you before it builds anything.** Ask for multiple-choice questions until it can write a spec, then build from the spec in a fresh session. [WFL-0001](entries/workflows/WFL-0001-interview-into-a-spec-then-build-fresh.md) · E1 · Anthropic docs

## Verifying work

- **Give Claude a check that comes back pass or fail, and put its command in AGENTS.md.** Then ask for the command's output as evidence, not a bare "all tests pass". [HKS-0001](entries/hooks-verification/HKS-0001-give-claude-a-pass-fail-check.md) · E1 · Anthropic docs
- **To make the check binding, run it from a Stop hook that exits 2 when it fails.** Exit 1, a timeout or a missing script lets Claude stop anyway, so test the hook. [HKS-0002](entries/hooks-verification/HKS-0002-stop-hook-exit-2-blocks-but-fails-open.md) · E1 · Anthropic docs

## Guardrails

- **Put "never" rules in deny rules, not in CLAUDE.md.** Deny rules hold in every permission mode. They match the command Claude writes, not what it's trying to do, so they aren't a security boundary; the sandbox is. [PRM-0001](entries/permissions-sandbox/PRM-0001-deny-rules-enforce-but-match-calls-not-intent.md) · E1 · Anthropic docs

## Skills

- **Make a workflow you want to start yourself a skill with `disable-model-invocation: true`.** Then only typing `/name` runs it, and Claude can't start it on its own. [SKL-0001](entries/skills/SKL-0001-user-started-workflows-in-a-manual-only-skill.md) · E1 · Anthropic docs
- **Test a new skill in a fresh session.** A skill that triggers isn't necessarily working, and the context left over from writing it hides gaps. [SKL-0001](entries/skills/SKL-0001-user-started-workflows-in-a-manual-only-skill.md) · E1 · Anthropic docs
