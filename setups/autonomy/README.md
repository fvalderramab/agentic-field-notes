# Autonomy levels

This file is the one definition of L0–L3. The playbook assigns a level to each task, and the overlays in this folder hold what a project needs before tasks run at that level.

| Level | You are | Where it runs | It ends with | Before using it |
| --- | --- | --- | --- | --- |
| **L0 Supervised** | At the keyboard, approving actions or a plan | Interactive, on your machine | Your review of each step | The baseline |
| **L1 Auto with gates** | Nearby and reachable | Interactive or background, on your machine, in auto mode | The task's pass/fail checks passing; a gate blocks completion until they do | L0, checks defined for the task, guardrails for irreversible actions |
| **L2 Unattended to PR** | Away | Isolated: a sandbox or a cloud session | A pull request you review, never a push to main | L1, isolation, CI running the same checks |
| **L3 Scheduled or long-running** | At work or asleep | Triggered without you, or running for hours | Pull requests and a report; stalls and failures notify you | L2, a trigger, limits on time, turns and usage, a notification, a kill switch |

- **What each level needs** comes from these definitions. The mechanisms that meet those needs come from research, below.
- **Overlays:** L0 needs none. L1, L2 and L3 get overlays in `l1/`, `l2/` and `l3/` (M4–M6) once their items are backed by entries.
- **Choosing a level for a task** is a playbook step (M3). Its rule must cite entries like any other item.

## Mechanisms under test

These are candidates, not recommendations. Each is adopted only after the research track in [ROADMAP.md](../../ROADMAP.md#unattended-research-track) has captured and tested it.

| Level | Candidate mechanisms | Milestone |
| --- | --- | --- |
| L1 | Auto mode, with trusted infrastructure described to it; a Stop hook that runs the project's checks; `/goal` with a completion condition | M4 |
| L2 | A cloud session; a local background session (`claude --bg`) in a worktree with the sandbox; `claude -p` with a budget cap; GitHub Actions; CI as the gate that can't be skipped | M5 |
| L3 | Cloud scheduled tasks; Projects; Desktop scheduled tasks; `/loop` in a background session; GitHub Actions on a schedule; Remote Control push notifications | M6 |
