# Playbooks

A playbook is a process for running a project with the setup, such as starting a new project. Each playbook is a folder with:

- a `README.md` that walks through the steps
- a `playbook.yaml` manifest that lists those steps as items

**The first playbook** is `new-project/` (M3–M4):

1. alignment and a PRD
2. vertical slices with pass/fail checks, each with an autonomy level
3. review
4. a `/retro` that sends lessons back to this repo

## Manifests

A playbook manifest has the same shape as a setup manifest ([`setups/README.md`](../setups/README.md)), with `kind: playbook`. Each step:

- names the entries that justify it in `justified_by`
- may list the setup items it relies on in `uses`, as `<setup>/<item>`

Every setup a step uses must appear in the playbook's `requires`, and the validator checks both rules.

```yaml
id: new-project
kind: playbook
title: "Start a new project"
summary: "From a vague idea to slices that run at the right autonomy level."
version: 0.1.0
requires: [baseline]
items:
  - id: align
    title: "Interview until the goal is clear, then write the PRD"
    justified_by: [WFL-0001]
    uses: [baseline/prd-template]
```

Changes under `playbooks/` are human-gated, like changes to setups.
