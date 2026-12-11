---
name: ml-craft
description: Build, debug, test, and review machine-learning training, evaluation, and serving workflows. Use for baselines, metrics, leakage prevention, time/entity splits, reproducibility, feature schemas, rollout, and monitoring.
---

# ML craft

Apply to the change at hand; repo instructions win.

## Evaluation & baselines

- State the prediction target, prediction time, downstream decision, and error costs first; match the metric to that decision and beat a simple baseline (current rule, majority class, or small model).
- For probabilities, check calibration and a proper scoring rule (log loss, Brier) rather than ranking alone. Tune decision thresholds on validation data using real costs, never on the final holdout.
- Report uncertainty and key subgroup metrics; distinguish offline metric lifts from actual product impact.

## Leakage & reproducibility gotchas

- Split before fitting any imputer, scaler, encoder, feature selector, or resampler; fit preprocessing strictly inside the training split/pipeline.
- Split by time or entity whenever random splits leak future observations or near-duplicate entities. Audit feature joins for point-in-time availability and exclude post-outcome fields.
- Record dataset snapshot/ID, feature schema, code revision, dependency versions, config, seeds, and metrics in the repo's existing tracker or a small manifest (do not introduce MLflow or orchestrators speculatively). Treat seeds as one input, not a bitwise-determinism guarantee.

## Training-serving parity & rollout

- Reuse the fitted preprocessing artifact in serving rather than reimplementing transforms; keep feature names, order, types, units, and missing/unseen-category semantics explicit.
- Treat model deserialization (pickle, custom loaders) as a code-execution risk, and load only trusted, verified artifacts.
- Version the model and input contract; keep rollback ready and evaluate on replayed traffic or canary/shadow runs when risk warrants it.
- Drift is an investigation trigger, not an automatic retrain signal (account for delayed labels and population shifts). Bound paid inference APIs with timeouts, spend/rate limits, and failure recovery.
- Do not force local training or heavy Python inference into Workers. Choose a runtime matching the workload.

## Verification

- Separate deterministic code tests (tiny fixture + golden inference path, unseen categories, missing/invalid fields, empty batches, leakage assertions) from statistical evaluation.
- Add a regression test for bug fixes when practical; otherwise verify closest observable behavior and disclose gaps.
- Run the repo's relevant code and eval checks, reporting dataset, baseline, metric, threshold, and uncertainty.

## Related

- [scikit-learn common pitfalls](https://scikit-learn.org/stable/common_pitfalls.html) · [scikit-learn evaluation](https://scikit-learn.org/stable/modules/model_evaluation.html) · [Google Rules of ML](https://developers.google.com/machine-learning/guides/rules-of-ml)
