# Setups

The product's configuration: what a new project gets. It comes in two parts:

- **The baseline** (`baseline/`, M3): what every project gets.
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

## Coming in M3

**Files and settings.** Items gain `files`, which are paths under the setup's `files/` folder mirrored into the project. Each file has a mode:

- `managed`: the setup owns it, and `/sync-setup` replaces it if the project hasn't changed it.
- `seeded`: written once, then the project's own.

Items also gain `settings` fragments, merged into the project's `.claude/settings.json` so that every hook and permission rule sits next to its justification.

**Tooling.** `/bootstrap` applies the baseline plus chosen overlays and writes a lockfile in the project. `/sync-setup` (M4) uses that lockfile to pull later changes.

## Changes to setups

Everything under `setups/` is human-gated:

- Agents draft changes in a pull request.
- The CI gate holds the pull request until the maintainer applies the `human-approved` label.
- Everything `/bootstrap` copies into a project comes from here and is MIT-licensed: a project keeps MIT's copyright notice, and owes no CC BY attribution.
