---
name: model-role-review
description: Review and recommend model, thinking-effort, and agent setups for Codex, Pi with installed plugins, OpenCode v2, and Grok Build. Use for model-role selection, subscription/quota tradeoffs, or reducing usage without sacrificing coding quality. Inspect native controls and current evidence; change configuration only when requested.
disable-model-invocation: true
---

# Model-role review

Recommend the simplest setup that delivers reliable work within the user's subscriptions and usage constraints. Optimize completed, verified tasks rather than benchmark rank, token price alone, or spending every provider's quota.

## Scope and safety

- Supported primary targets are **Codex, Pi with its installed plugins, OpenCode v2, and Grok Build**. Default to the invoking client; inspect all four only when requested. **Claude Code (`claude`)** and **Antigravity (`agy`)** are supported as read-only native baselines for compaction and context-window parity.
- Read the relevant adapters: [Codex](references/codex.md), [Pi](references/pi.md), [OpenCode v2](references/opencode.md), [Grok Build](references/grok.md). Resolve relative paths from this skill directory.
- Accept the user's current subscription confirmation and verify each client's auth route separately. An installed model, stored credential, or ready check is not proof that inference works. Report failed access without assuming the subscription was cancelled.
- Stay recommendation-only unless configuration changes are requested. Do not log in, install plugins, buy credits, redeem resets, change permissions, enable services, or introduce paid or API fallbacks. Keep credentials and account identifiers private.
- For unavailable targets or routes, give prerequisites and a clearly conditional proposal rather than claiming a working setup.

## 1. Inspect only what can change the decision

Start with `bash <skill-directory>/scripts/inventory.sh --harness <codex|pi|opencode|grok|claude|agy>` for each requested target. It collects compact metadata without inference and requires `jq`. Follow up on missing or decision-relevant facts using the adapter. Do not repeat successful probes or dump entire configs or catalogs into context.

Establish:
- Installed version, effective config and overrides, saved versus active model.
- Subscription versus API or credit billing, actual model selectors, and supported efforts for viable candidates.
- Effective context windows and auto-compaction thresholds (`models.json` `modelOverrides` and `compaction.modelOverrides` in Pi versus each native client's defaults).
- Current usage and reset windows plus relevant recent history, where safely available.
- Real consumers: **main and planning, implementation workers, scouts, reviewers**, plus enabled helpers that make extra calls (such as `goal.ts` evaluators, `btw`, and `answer`).

Classify controls as independently configurable, inherited/shared, session-only, or unsupported. Inspect installed plugin behavior and spawn precedence rather than inventing a universal role registry. Preserve disabled helpers. Do not create extra agents just to fill a role table.

## 2. Choose models and effort

Research only plausible contenders. Reuse recent evidence after checking applicability; fetch current sources when availability, pricing, limits, or quality may have changed.

- Prefer transparent independent coding/workload evaluations; use vendor docs for native controls, billing, and capabilities. Label vendor quality claims as such.
- Record important sources with URL, date when available, model/effort, and harness. Do not transfer native-agent scores to another harness or treat a max-effort result as evidence for medium.
- For each real workload, choose the **lowest effort adequately supported** by evidence or representative local results. Label untested role assignments as inferred. Higher effort can increase latency, usage, and out-of-scope edits without improving correctness.
- Keep consequential planning, ambiguous debugging, and final acceptance on the stronger suitable model. Route bounded, testable execution to another subscription when its quality is adequate; do not require near-identical aggregate benchmark scores for such tasks.
- Explicitly name the model and supported effort for configurable roles. Use exact native selectors. If effort is automatic or coupled, state that instead of inventing a setting.

## 3. Check native model-parameter parity

When Pi shares models across subscriptions, align each model's effective context window and compaction threshold (`contextWindow - reserveTokens`) with its native client's auto-compaction default rather than API pricing cliffs.

- Use `compaction.modelOverrides.<provider/model>.reserveTokens` on large-window models instead of shrinking `contextWindow` in `models.json` when the native client keeps the full window open, so Pi does not trigger false overflow rollbacks.
- Override `contextWindow` in `~/.pi/agent/models.json` only when the native client itself enforces a sub-maximum window (for example, Codex on `gpt-6.2-sol` or Grok Build on `grok-4.7`).
- Verify helper and evaluator model lists (such as `PREFERRED_EVALUATORS` in `~/repos/dotfiles/pi/extensions/goal.ts`) still resolve to fast, authenticated, cross-family models in the live catalog.

## 4. Manage the actual bottleneck

Separate **subscription allowance, purchased credits, billed API spend, API-equivalent estimates, tokens, and latency**. Shared account pools may span harnesses: changing clients or models does not reset them. Do not infer five-hour burn from API prices or token totals unless the subscription's conversion is established.

When the user frequently exhausts a short window:
- Reserve the scarce strong-model allowance for judgment and acceptance; use adequately capable workers on a separately authorized subscription.
- Avoid unnecessary fan-out, full-history forks, duplicate planning/review, exhaustive research, repeated retries, and always-on helper calls. Check helper and compaction model inheritance.
- Recommend normal and escalation settings, with concrete escalation triggers. Do not default every role to high/xhigh/max or claim a precise savings percentage without measurement.
- State the quality/capacity conflict if no adequate subscription route fits. A cheaper or unused model is not automatically an acceptable substitute.

Use existing outcomes first. Run bounded inference trials only when an evidence gap could change the choice and the user authorizes the usage; obtain a spend cap before metered trials. Prefer deterministic config/schema checks for setup validation. A small smoke test proves only the exercised behavior.

## 5. Deliver and apply only when asked

Keep the report proportional:
1. Verdict, usable routes, and material blockers.
2. Compact role table: current → recommended model/effort, native control, rationale, and measured/inferred/unknown evidence.
3. Exact minimal config or launch proposals, usage-saving workflow, and escalation rules.
4. Dated sources and consequential uncertainties. Distinguish current usage from estimates; explain what would change the recommendation.

Do not claim an objectively measured “optimal” setup without comparative workload evidence. Do not mandate exhaustive catalog studies, every theoretical role, or costly benchmarks for a routine recommendation.

If application is authorized, re-read the target files, validate syntax/selectors/precedence, and edit surgically. Preserve unrelated settings, permissions, and billing policy. Verify effective metadata without inference first; run approved behavioral checks where needed. Report changed paths, verification limits, and reload/new-session requirements. A saved pin is not a live model switch.
