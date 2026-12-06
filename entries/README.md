# Entries

**One claim per file:** `entries/<area>/<ID>-<slug>.md`. The ID prefix must match the folder, and the validator checks it.

| Folder | Prefix | Covers |
| --- | --- | --- |
| `context/` | CTX | CLAUDE.md and AGENTS.md, rules, memory, compaction |
| `skills/` | SKL | Skills, and the custom commands merged into them |
| `subagents-orchestration/` | SUB | Subagents, parallel sessions, orchestration |
| `hooks-verification/` | HKS | Hooks, checks that gate completion, review |
| `permissions-sandbox/` | PRM | Permission rules and modes, sandboxing |
| `mcp-tools/` | MCP | MCP servers and tools |
| `workflows/` | WFL | Planning, PRDs, vertical slices, TDD, review loops |
| `autonomy/` | AUT | Autonomy levels and unattended runs: auto mode, `/goal`, background and cloud sessions, scheduled tasks, headless runs, GitHub Actions |

**IDs:** the prefix plus four digits, taking the next free number in the folder, for example `CTX-0001`.

**Slugs:** kebab-case.

**Starting point:** the [template](../schemas/entry.template.md).

**Retired entries:** deprecated and superseded entries stay as history; entries are never deleted.
