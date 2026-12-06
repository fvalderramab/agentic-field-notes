---
id: HKS-0002
title: "A Stop hook that exits 2 keeps Claude working, but a broken one doesn't block"
summary: "A Stop hook blocks Claude from ending its turn only by exiting 2 (or returning decision block), with stderr as the reason; a crash, a timeout, exit 1 or a missing script lets the turn end."
status: unverified
evidence: E1
claim_type: feature-fact
applies_to:
  - tool: claude-code
    versions: ">=2.1.295"
sources:
  - url: https://code.claude.com/docs/en/hooks
    type: docs
    level: E1
    title: "Hooks reference"
    affiliation: Anthropic
    accessed: 2026-12-06
    quote: "A hook that blocks by exiting 2 routes the same way as `reason`: Claude receives the stderr message as the explanation for why it should continue."
  - url: https://code.claude.com/docs/en/best-practices
    type: docs
    level: E1
    title: "Best practices for Claude Code"
    affiliation: Anthropic
    accessed: 2026-12-06
  - url: https://ai.engineer/talks/vlfCjWuv4es-rethinking-claude-code-best-practices
    type: talk
    level: E1
    title: "Rethinking Claude Code Best Practices"
    author: "Lydia Hallie"
    affiliation: Anthropic
    accessed: 2026-12-06
    timestamp: "13:04"
captured: 2026-12-06
last_verified: 2026-12-06
review_by: 2027-03-06
volatility: high
tags: [hooks, stop-hook, verification, gates]
related: [HKS-0001, HKS-0003]
---

## Claim

A Stop hook runs each time Claude tries to end its turn. Exiting 2 blocks the stop, and the hook's stderr goes to Claude as the reason to keep working. Printing `{"decision": "block", "reason": "…"}` and exiting 0 does the same. Any other failure lets the turn end. That covers exit 1, a crash, a timeout, invalid JSON, and a missing script. `onFailure: "block"` has no effect on Stop hooks.

## Why it matters

The baseline's `check-gate` item is a Stop hook that runs the project's checks. If the hook script is missing, mistyped or crashes, the gate silently stops gating, and Claude ends its turn as if the checks passed. So the hook must exit exactly 2 on a failing check, and be tested. CI on the pull request has to stay the backstop for a gate that fails open.

## How to apply

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [ { "type": "command", "command": "sh \"$CLAUDE_PROJECT_DIR/.claude/hooks/stop-check.sh\"", "timeout": 300 } ] }
    ]
  }
}
```

In the script:

- If nothing changed, exit 0.
- Run the check. On failure, print the tail of its output to stderr and exit 2. Don't pass the test tool's own exit code through: most tools exit 1 on failure, which lets Claude finish. Translate it instead: `scripts/check || exit 2`.
- Read `stop_hook_active` from the JSON on stdin, which is true when Claude is already continuing because of a stop hook. Or keep your own block counter, and after a few failed attempts exit 0 with a `systemMessage` so the person knows.
- Wrap path placeholders in double quotes, or use exec form.

## Evidence

- **Hooks reference** (Anthropic, accessed 2026-12-06):
  - Exit 2 on Stop "prevents Claude from stopping". stderr reaches Claude the way the JSON `reason` does.
  - Exit 0 means success, and exit 1 or any other code is a non-blocking error. A timed-out hook is cancelled and makes no decision.
  - On Stop, an exit 2 with blank stdout and "No such file" or "can't open" in stderr is treated as a missing script, which is non-blocking. The page suggests printing `decision: "block"` JSON and exiting 0 instead.
  - `onFailure` (v2.1.295) has no effect on Stop, because Claude can't repair a hook that won't run.
  - There's built-in loop protection: after eight consecutive continuations, Claude Code overrides the next block and ends the turn. The count resets whenever Claude calls a tool, and `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP` raises the cap.
  - A printed `continue: false` beats exit 2.
  - Stop has no matcher, doesn't fire when the user interrupts, and is replaced by StopFailure on API errors.
- **Lydia Hallie, "Rethinking Claude Code Best Practices"** (Anthropic, accessed 2026-12-06). Around 13:04 she warns that test tools usually exit 1 on failure, and that a hook passing that 1 through lets the task be marked complete anyway. The script has to exit 2 to send Claude back. She describes this for a hook that runs when Claude marks a task complete, and the same rule holds for Stop. This entry paraphrases the auto-captioned transcript.
- **Best-practices docs** (Anthropic, accessed 2026-12-06). The page gives a Stop hook that runs a typecheck as its example of a harness-enforced check, and states the same exit-2 and stderr behavior and the eight-block cap.

## Caveats

- **Trust:**
  - In interactive sessions, hooks from every settings file are held back until you accept the workspace trust dialog for the folder.
  - `claude -p` and SDK sessions treat the folder as trusted, so a repository's committed hooks run even in a folder you never trusted.
- **Surfaces:** the docs say hook events fire the same way in the terminal, IDE, Desktop and cloud sessions, but cloud sessions don't read your local `~/.claude/settings.json`. Whether every unattended surface runs project hooks is an open question for M5.
- **Background runs:** for long background runs, `/goal` is a built-in prompt-based Stop hook. It judges a condition rather than running a command, so it's not deterministic.
- **Permissions:** command hooks run with your full user permissions.

## History

- 2026-12-06: captured from "Hooks reference" and "Best practices for Claude Code" (unverified, E1).
- 2026-12-06: added Lydia Hallie's talk as a source (unverified, E1).
