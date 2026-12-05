# Experiments

Reproducible tests that back E2 claims.

Each experiment lives in `EXP-NNNN-<slug>/` and contains:

- `README.md`: hypothesis, setup, results, verdict
- `setup/`: the exact configuration used
- `tasks/`: task prompts, each with a pass/fail check
- `results.csv`

An entry links its experiment through `tested_on[].experiment`, and the validator checks that the folder exists.

There are no experiments yet.
