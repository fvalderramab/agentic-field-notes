# Tips for using Claude Code well

Practical tips, each one or two lines, grouped by what you're doing. Every tip links to the entry behind it, which has the sources, the versions it was checked against, and the date to check it again. The level after each tip is the entry's evidence level, defined in the [README](README.md#evidence-levels). The names after it are who says so.

So far the sources are Anthropic's docs and engineers, two practitioners (Matt Pocock and Lauren Tan), GitHub's docs and one study. Where they disagree, the entry says so.

Last reviewed: 2026-12-06, against Claude Code 2.1.337.

## Writing instructions (CLAUDE.md, AGENTS.md)

- **Write down only what Claude can't learn from the code:** the exact test and lint commands, places where the code misleads, decisions that aren't recorded, and anything you've corrected twice. Cut descriptions of layout and architecture; in one study, repository overviews didn't help agents. [CTX-0001](entries/context/CTX-0001-instructions-hold-only-what-the-repo-cant-tell.md) · E1 · Anthropic docs; Lydia Hallie (Anthropic); Gloaguen et al.
- **Keep each file under 200 lines, in plain words.** IMPORTANT and ALL CAPS make current models over-apply a rule. After switching models, run `/doctor prompt-audit` to find instructions the new model doesn't need. [CTX-0001](entries/context/CTX-0001-instructions-hold-only-what-the-repo-cant-tell.md) · E1 · Anthropic docs; Lydia Hallie
- **When you correct Claude for the same thing twice, turn the correction into a check.** A lint rule, a type or a test catches it every time; another line in CLAUDE.md only asks. Keep instructions for judgment calls. [HKS-0005](entries/hooks-verification/HKS-0005-turn-corrections-into-checks.md) · E4 · Lauren Tan
- **Keep AGENTS.md as the one shared file, and start CLAUDE.md with `@AGENTS.md`.** Without the import, adding any CLAUDE.md or CLAUDE.local.md quietly stops Claude from reading AGENTS.md. [CTX-0002](entries/context/CTX-0002-import-agents-md-from-claude-md.md) · E1 · Anthropic docs

## Planning and slicing

- **Have Claude interview you before it builds anything.** It should look up facts in the repo itself, ask you only for decisions, and give a recommended answer with each question. When it can write a spec, build from the spec in a fresh session. [WFL-0001](entries/workflows/WFL-0001-interview-into-a-spec-then-build-fresh.md) · E1 · Anthropic docs; Matt Pocock
- **Have Claude build one feature at a time.** Each feature stays "failing" until its end-to-end checks pass, and only then does the next one start. [WFL-0003](entries/workflows/WFL-0003-one-feature-at-a-time-with-pass-fail-status.md) · E1 · Justin Young (Anthropic); Matt Pocock
- **Slice vertically, and check the breakdown yourself.** Each slice cuts through every layer it needs and can be demoed alone. Agents propose layer-by-layer slices even when told not to. [WFL-0003](entries/workflows/WFL-0003-one-feature-at-a-time-with-pass-fail-status.md) · E1 · Matt Pocock; Justin Young

## Working across sessions

- **Run `/clear` between unrelated tasks and between phases.** Plan, build and review each get a fresh context, and the state lives in files. After two failed corrections, clear and write a better prompt instead of a third correction. [CTX-0003](entries/context/CTX-0003-fresh-context-per-task.md) · E1 · Anthropic docs; Matt Pocock
- **End every session with a commit and a short note on where you stopped.** Start the next one by reading the note and the git log, and running the checks. Then a session can stop anywhere. [WFL-0002](entries/workflows/WFL-0002-progress-file-and-commits-let-sessions-resume.md) · E1 · Justin Young (Anthropic)

## Verifying work

- **Give Claude a check that comes back pass or fail, and put its command in AGENTS.md.** Then ask for the command's output as evidence, not a bare "all tests pass". [HKS-0001](entries/hooks-verification/HKS-0001-give-claude-a-pass-fail-check.md) · E1 · Anthropic docs; Lydia Hallie; Justin Young
- **Write the failing test first, then the code.** Tests an agent writes after the code tend to be bent to fit it. [WFL-0004](entries/workflows/WFL-0004-write-the-failing-test-first.md) · E4 · Matt Pocock
- **Make the first check the one that rules out the plausible wrong answer.** For a login migration, check that existing sessions survive, not just that login works. [HKS-0001](entries/hooks-verification/HKS-0001-give-claude-a-pass-fail-check.md) · E1 · Lydia Hallie
- **Ask Claude to test as a user would, end to end.** Unit tests and `curl` calls pass on features that don't actually work. [HKS-0001](entries/hooks-verification/HKS-0001-give-claude-a-pass-fail-check.md) · E1 · Justin Young
- **To make the check binding, run it from a Stop hook that exits 2 when it fails.** A test tool's own exit code 1 lets Claude finish anyway, so translate it: `scripts/check || exit 2`. A crashing or missing hook script doesn't block either, so test the hook. [HKS-0002](entries/hooks-verification/HKS-0002-stop-hook-exit-2-blocks-but-fails-open.md) · E1 · Anthropic docs; Lydia Hallie
- **Have a fresh context review the change before you do.** Run `/code-review`, or use a read-only reviewer subagent, against the spec, and ask only for correctness gaps ("skip style"). [HKS-0004](entries/hooks-verification/HKS-0004-fresh-context-review-before-human.md) · E1 · Anthropic docs; Lydia Hallie; Matt Pocock
- **Run the same checks in CI on every pull request.** Local hooks can be skipped or break; CI on the pull request, required by branch protection, is the gate a session can't skip. [HKS-0003](entries/hooks-verification/HKS-0003-same-checks-in-ci-on-every-pr.md) · E1 · Lydia Hallie; Anthropic docs

## Guardrails

- **Before adding a permission rule, ask: could I undo this if Claude got it wrong once?** If yes, leave it to the model. If not (deleting for good, exposing a secret, sending something outside), deny it or make it ask. [PRM-0002](entries/permissions-sandbox/PRM-0002-choose-rules-by-reversibility.md) · E1 · Lydia Hallie; Anthropic docs
- **Put "never" rules in deny rules, not in CLAUDE.md.** Deny rules hold in every permission mode. They match the command Claude writes, not what it's trying to do, so they aren't a security boundary. The sandbox adds limits the operating system enforces, but only for shell commands. [PRM-0001](entries/permissions-sandbox/PRM-0001-deny-rules-enforce-but-match-calls-not-intent.md) · E1 · Anthropic docs; Lydia Hallie
- **In auto mode, Claude may push to `main` without asking.** Protect `main` with a branch rule, and keep `git push` as an ask rule. [AUT-0001](entries/autonomy/AUT-0001-auto-mode-classifier-behind-permission-rules.md) · E1 · Anthropic docs
- **Auto mode catches most dangerous commands, not all.** In an Anthropic study it blocked 89% of planted dangerous commands, where people caught about 14%. For a guarantee, use a deny rule. [AUT-0001](entries/autonomy/AUT-0001-auto-mode-classifier-behind-permission-rules.md) · E1 · Lydia Hallie, citing an Anthropic study

## Private data

- **Keep secrets and personal data out of git from the first commit.** Once pushed, data stays in forks, clones and cached views even after a history rewrite. If a secret leaks, rotate it first. [PRM-0003](entries/permissions-sandbox/PRM-0003-keep-secrets-and-personal-data-out-of-git.md) · E1 · GitHub docs; Lydia Hallie

## Skills

- **Make a workflow you want to start yourself a skill with `disable-model-invocation: true`.** Then only typing `/name` runs it, and Claude can't start it on its own. [SKL-0001](entries/skills/SKL-0001-user-started-workflows-in-a-manual-only-skill.md) · E1 · Anthropic docs
- **Teach Claude a new kind of work with a skill, not a new agent.** Keep SKILL.md short, put templates beside it, and when Claude keeps writing the same script, save the script in the skill. [SKL-0002](entries/skills/SKL-0002-give-one-agent-skills-not-new-agents.md) · E1 · Barry Zhang and Mahesh Murag (Anthropic); Anthropic docs
- **Test a new skill in a fresh session.** A skill that triggers isn't necessarily working, and the context left over from writing it hides gaps. [SKL-0001](entries/skills/SKL-0001-user-started-workflows-in-a-manual-only-skill.md) · E1 · Anthropic docs
