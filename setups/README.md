# Setups

The product's configuration: what a new project gets. It comes in two parts:

- **The baseline** ([`baseline/`](baseline/)): what every project gets. Its README explains each item.
- **Overlays:** small additions along two axes.
  - **Autonomy** (`autonomy/l1`, `l2`, `l3`): what a project needs before tasks run at that level. The levels are defined in [`autonomy/README.md`](autonomy/README.md). L0 needs nothing beyond the baseline.
  - **Project type** (`project-types/<name>/`): added only when a real project needs one; see [`project-types/README.md`](project-types/README.md).

## Manifests

Each setup is a folder with a `setup.yaml` manifest. The manifest lists the setup's **items**. An item is one decision: a hook, a permission rule, a template, a convention.

**Every item names the entries that justify it**, and the validator enforces this:

- `justified_by` lists one or more entry IDs.
- Each of them must exist, and must not be rejected, deprecated or superseded.
- Retiring an entry therefore fails the check until every setup item that relied on it is updated.

```yaml
id: l2                     # the folder name
kind: overlay              # baseline | overlay (playbooks use kind: playbook)
axis: autonomy             # overlays only: autonomy | project-type
level: L2                  # autonomy overlays only
title: "L2: unattended, ends in a pull request"
summary: "What a project needs before tasks run unattended."
version: 0.1.0
requires: [baseline, l1]   # setups applied first
items:
  - id: pr-only            # referenced elsewhere as l2/pr-only
    title: "Unattended runs push a branch and open a pull request, never push main"
    justified_by: [AUT-0003, PRM-0002]
```

The full rules are in [`schemas/manifest.schema.json`](../schemas/manifest.schema.json) and `scripts/lib/manifests.mjs`.

## Files and settings

Besides `justified_by`, a setup item can ship two kinds of thing to a project:

```yaml
items:
  - id: check-gate
    title: "One scripts/check, enforced by a Stop hook"
    justified_by: [HKS-0001, HKS-0002]
    files:                     # copied from <setup>/files/<path> to <project>/<path>
      - { path: scripts/check, mode: seeded, executable: true }
      - { path: .claude/hooks/stop-check.sh, mode: managed, executable: true }
    settings:                  # merged into the project's .claude/settings.json
      hooks:
        Stop:
          - hooks:
              - { type: command, command: 'sh "$CLAUDE_PROJECT_DIR/.claude/hooks/stop-check.sh"' }
```

**File modes:**

- `managed`: the setup owns the file. `/sync-setup` (M4) replaces it while the project hasn't changed it, and shows a conflict when it has.
- `seeded`: written once, then the project's own. `/sync-setup` leaves it alone.

**Settings:** a fragment may hold only `permissions` (`allow`, `ask`, `deny`) and command `hooks`. A key gets added to the schema when an item needs it, so every setting a project receives sits next to the entries that justify it. A project's `.claude/settings.json` comes only from these fragments; no setup ships that file.

**What the validator checks** (`scripts/lib/manifests.mjs`):

- every target path is relative and normalized, and never inside `.git/`, `.claude/settings*.json` or the lockfile
- every listed file exists under `files/`, every file there is listed, and each executable bit matches the item's `executable`
- no path, permission rule or hook is shipped by two items, and no rule is allowed in one setup but denied in another
- a hook's `$CLAUDE_PROJECT_DIR/<script>` is shipped by its setup or one it requires
- no matcher sits on an event that ignores matchers, such as Stop

**Executable bits:** this repo may run with `core.fileMode=false`, which makes git ignore the bit on disk. After `chmod +x`, also run `git update-index --chmod=+x <file>`. CI checks out the mode git records, so it catches a mismatch.

**Template files that look like this repo's own:** `files/` holds a project's `CLAUDE.md`, `AGENTS.md`, `.gitignore` and `.claude/` folder. Claude Code would load a subdirectory's CLAUDE.md as instructions here. So this repo's `.claude/settings.json` excludes every `CLAUDE.md` and `AGENTS.md` under `setups/` with `claudeMdExcludes`. The nested `.gitignore` applies only inside its `files/` folder, and GitHub runs workflows only from the repository root.

## Explaining each item

Every setup item and playbook step is explained in plain language, in the `README.md` beside its manifest. Under a `## Items` heading, each one gets a `` ### `item-id` `` section with four parts, each a paragraph or a list after its label:

- **What it does:** what the project gets.
- **Why:** the reason, citing the entries by ID.
- **How I use it:** what I do with it day to day.
- **When not to:** its limits, and when to leave it out.

The validator fails when an item has no section, a section lacks a part, or a section matches no item.

## Tooling

`/bootstrap` (M3) applies the baseline plus chosen overlays and writes a lockfile, `.claude/setup.lock.json`, in the project. `/sync-setup` (M4) uses that lockfile to pull later changes.

## Changes to setups

Everything under `setups/` is human-gated:

- Agents draft changes in a pull request.
- The CI gate holds the pull request until the maintainer applies the `human-approved` label.
- Everything `/bootstrap` copies into a project comes from here and is MIT-licensed: a project keeps MIT's copyright notice, and owes no CC BY attribution.
