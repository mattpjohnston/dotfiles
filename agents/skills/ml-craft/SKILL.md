---
name: ml-craft
description: Build, debug, test, and review machine-learning and AI evaluation, training, and serving workflows. Use for baselines, metrics, leakage prevention, time/entity splits, LLM evals, reproducibility, feature schemas, rollout, and monitoring.
---

# ML craft

Apply to the change at hand; repo instructions win.

## Evaluation, baselines, and error analysis

- State the prediction target, prediction time, downstream decision, and error costs first. Match the metric to that decision (use PR-AUC or cost-weighted metrics rather than raw accuracy on imbalanced targets) and beat a simple baseline (current heuristic, majority class, or small model).
- For probabilities, check calibration and a proper scoring rule (log loss, Brier) rather than ranking alone. Tune decision thresholds on validation data using real costs, never on the final holdout.
- Report uncertainty, slice metrics across key subgroups, and inspect actual error cases before tuning hyperparameters. Distinguish offline metric lifts from product impact.

## Leakage and reproducibility gotchas

- Split before fitting any imputer, scaler, encoder, target encoder, feature selector, or resampler; fit preprocessing strictly inside the training split or pipeline.
- Split by time or entity whenever random splits leak future observations or near-duplicate entities (same user, session, or document). Audit feature joins for point-in-time availability (`event_time < prediction_time`) and exclude post-outcome fields.
- Record dataset snapshot or ID, feature schema, code revision, dependency versions, config, seeds, and metrics in the repo's existing tracker or a small manifest (do not introduce MLflow or orchestrators speculatively). Treat seeds as one input, not a bitwise-determinism guarantee.

## LLM and RAG evaluation discipline

- Evaluate prompts, RAG pipelines, and agent workflows on a versioned golden set built from real failure modes rather than eyeballing a few examples. Pin prompt templates, model IDs, and schema versions alongside eval scores.
- Prefer deterministic checks (schema validation, code execution, exact match) before LLM-as-judge. When using an LLM judge, calibrate it against human-labeled examples and prefer a separate model family from the generator.
- Separate retrieval quality (recall@k, groundedness) from generation quality when debugging RAG. Fail closed on structured-output parse errors and bound token, latency, and spend budgets.

## Training-serving parity and rollout

- Reuse the fitted preprocessing artifact in serving rather than reimplementing transforms; keep feature names, order, types, units, and missing or unseen-category semantics explicit.
- Treat model deserialization (pickle, custom loaders) as a code-execution risk, and load only trusted, verified artifacts.
- Version the model and input contract; keep rollback ready and evaluate on replayed traffic or canary/shadow runs when risk warrants it. Watch for degenerate feedback loops and delayed-label bias.
- Drift is an investigation trigger, not an automatic retrain signal (account for delayed labels and population shifts). Do not force local training or heavy Python inference into Workers; choose a runtime matching the workload.

## Verification

- Separate deterministic code tests (tiny fixture plus golden inference path, unseen categories, missing or invalid fields, empty batches, leakage assertions) from statistical evaluation.
- Add a regression test for bug fixes when practical; otherwise verify closest observable behavior and disclose gaps.
- Run the repo's relevant code and eval checks, reporting dataset, baseline, metric, threshold, and uncertainty.

## Related

- [scikit-learn common pitfalls](https://scikit-learn.org/stable/common_pitfalls.html) · [scikit-learn evaluation](https://scikit-learn.org/stable/modules/model_evaluation.html) · [Google Rules of ML](https://developers.google.com/machine-learning/guides/rules-of-ml)
- Grounded in *Designing Machine Learning Systems*, *AI Engineering*, and *Google Rules of ML*.
