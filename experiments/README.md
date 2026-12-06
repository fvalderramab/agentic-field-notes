# Experiments

Reproducible tests that back E2 claims. They test the setup's decisions, above all the autonomy levels. The planned ones, from [ROADMAP.md](../ROADMAP.md):

- **EXP-0001 (M4):** does a completion gate make L1 runs finish with passing checks?
- **EXP-0002 (M5):** a cloud session vs. a local background session for L2 slices
- **EXP-0003 (M6):** how reliable are overnight L3 runs?

Each experiment lives in `EXP-NNNN-<slug>/` and contains:

- `README.md`: hypothesis, setup, results, verdict
- `setup/`: the exact configuration used
- `tasks/`: task prompts, each with a pass/fail check
- `results.csv`

An entry links its experiment through `tested_on[].experiment`, and the validator checks that the folder exists.

There are no experiments yet.
