# Baseline v0

What every new project gets in its first week, before any overlay. Every item cites the entries that justify it in [`setup.yaml`](setup.yaml), and each is explained below.

`/bootstrap` (M3) copies the files in [`files/`](files/) into a project and merges the settings into its `.claude/settings.json`. `/sync-setup` (M4) brings later changes.

- **Managed** files belong to the setup: change them here, not in the project.
- **Seeded** files are written once, and then belong to the project.

| Item | What the project gets |
| --- | --- |
| `instructions` | `AGENTS.md` (seeded), `CLAUDE.md` (managed) |
| `check-gate` | `scripts/check` (seeded), `.claude/hooks/stop-check.sh` (managed), a Stop hook setting |
| `ci` | `.github/workflows/check.yml` (seeded) |
| `guardrails` | deny and ask rules in `.claude/settings.json` |
| `private-data` | `.gitignore` (seeded), `scripts/check-private.sh` (managed) |
| `progress` | rules in `AGENTS.md` |

The playbook's `align` and `slice` skills join this baseline in M3's next chunk.

## Items

### `instructions`

**What it does:** gives the project one short instruction file, `AGENTS.md`, that any coding agent reads. A `CLAUDE.md` starts with `@AGENTS.md`, so Claude Code loads it too, and adds a few lines about the Claude Code setup.

**Why:** the instruction file loads in every session, so every line costs attention on every task. It should hold only what Claude can't learn by reading the code (CTX-0001). Claude Code reads `AGENTS.md` by itself only when there's no CLAUDE.md, and even a personal `CLAUDE.local.md` stops that. The import works in every case and never loads the file twice (CTX-0002).

**How I use it:** after the alignment interview, add what the code can't tell: the exact commands, places where the code misleads, decisions that aren't written down. When a correction repeats, try a check first. After a model upgrade, run `/doctor prompt-audit`.

**When not to:** don't describe the folder layout, the stack or the architecture: Claude reads those from the code. Don't use it for rules that must hold every time. Those belong in a hook, a deny rule or `scripts/check`.

### `check-gate`

**What it does:** puts every deterministic check behind one command, `scripts/check`. A Stop hook runs it whenever Claude tries to end a turn with changes, and sends Claude back to fix failures, up to three times. `scripts/check` starts with the private-data check, and the first slice adds the language's checks: lint, types, tests.

**Why:** Claude can keep going without you watching when "done" is a check that comes back pass or fail (HKS-0001). A Stop hook blocks the end of a turn only by exiting 2, so the hook translates the check's failure into exit 2 (HKS-0002). Each correction that becomes a check here is enforced every time, unlike a line of instructions (HKS-0005).

**How I use it:** add a check to `scripts/check` whenever a slice needs one, and keep it fast enough to run at the end of every turn. If the hook gives up after three tries, run `scripts/check` yourself and read the failure.

**When not to:** don't use it for judgment calls such as wording or design. Those go to review. If the full check gets slow, have the hook run a fast subset, and leave the rest to CI.

### `ci`

**What it does:** runs the same `scripts/check` in GitHub Actions on every pull request and every push to `main`.

**Why:** a Stop hook can break or be skipped: a missing script doesn't block, and `claude --bare` skips hooks. CI on the pull request is the gate a session can't skip (HKS-0003).

**How I use it:**

1. Once the stack is chosen, add its toolchain setup step to the workflow.
2. On GitHub, protect `main`: require a pull request, and make the "scripts/check" job a required status check.
3. Apply the rule to administrators too.

**When not to:** don't put checks in CI that `scripts/check` doesn't run. Then the pull request could fail for reasons Claude never saw locally.

### `guardrails`

**What it does:** adds permission rules to `.claude/settings.json`:

- **Deny:** reading `.env` files and SSH keys, force pushes, `git reset --hard`, `git clean -f` and merging pull requests.
- **Ask:** before any other `git push`.

**Why:** a rule is worth having for actions you couldn't undo if Claude got them wrong once (PRM-0002). Deny rules hold in every permission mode, auto mode included (PRM-0001). Auto mode may push to the default branch without asking, so pushes ask first (AUT-0001).

**How I use it:**

- If a prompt asks to push, check the branch and say yes.
- Merge pull requests yourself on GitHub.
- If a rule gets in the way of something reversible, remove it rather than piling on exceptions.

**When not to:** don't treat these rules as a security boundary. They match the command Claude writes, so `git -C . push` slips past the ask rule (PRM-0001). Branch protection on `main` is what actually holds. Don't add rules for preferences; every rule misfires sometimes and needs upkeep.

### `private-data`

**What it does:** keeps real personal data and keys out of git. They live in a `private/` folder that the seeded `.gitignore` ignores, along with `.env` files. `scripts/check-private.sh` fails `scripts/check` if git ever tracks one of them, even after a forced `git add -f`.

**Why:** pushed data can't be fully taken back. It stays in clones, forks and cached views even after a history rewrite, and personal data, unlike a key, can't be rotated (PRM-0003). Keeping it out of git also keeps it out of cloud sessions, which start from a fresh clone.

**How I use it:** put the real profile and any keys in `private/`. Tests and fixtures use synthetic data only. If a secret is ever committed, rotate it first, then remove it.

**When not to:** this keeps data out of git, not off the network. When a skill reads `private/` to do its work, that text goes to the model in the prompt. Decide in the alignment interview what may be read.

### `progress`

**What it does:** adds two rules to `AGENTS.md`:

- Before a session stops, it commits what passes and writes "Where I stopped" and "Next step" in the slice file.
- When a session starts, it reads those notes and the git log, and runs `scripts/check`.

**Why:** each session starts with no memory of the last. A progress note plus descriptive commits let a fresh session pick up quickly (WFL-0002). It also makes it cheap to start each task in a fresh context, with the state in files (CTX-0003). Time on a project varies, so any session must be safe to stop anywhere.

**How I use it:** before you leave, ask Claude to update the slice file and commit. When you come back, start a fresh session and say which slice to continue.

**When not to:** don't use the progress note as a design document. Decisions belong in the PRD or the slice's own sections, and the note says only where work stands. If the note and the git log disagree, trust the log.
