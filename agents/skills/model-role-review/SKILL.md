---
name: model-role-review
description: Review the six shared ws roles, including when a new frontier model becomes available, and recommend a change only when the latest frontier models would change a role. Compare at the effort we would run. Apply a change only after Matt says yes.
disable-model-invocation: true
---

# Model-role review

Quality first. Recommend a role change only when independent evidence, at the effort we would actually run, shows that the current chain is no longer the quality choice. Do not pick the lowest adequate effort.

Read the current chains, aliases and fixed benchmarks from ws `~/agent-computer/lib/roles.tsv` every time. The six shared roles are build, craft, research, review, operate and volume. The `# alias` comments name the aliases and the `# bench` lines hold the fixed benchmarks. Do not rely on a remembered chain.

xhigh is the default. high is the floor. Opus stays at high. Keep it simple. Review never uses the author's family. Antigravity Opus 5.5 and Sonnet 5.5 stay out. Grok and OpenCode Go stay out of the table.

## Scope and safety

- Stay recommendation-only unless Matt says yes to applying a change.
- Do not log in, buy credits, or introduce paid or API fallbacks. Do not start a model job for the comparison.
- Do not touch `lib/usage-cap.sh`, `pstack-models.md`, or Cursor credit-spending agents.
- Keep credentials private.

## Compare

Compare the models in the current chains plus any newer frontier model included in ChatGPT Pro, Claude Max or Gemini Ultra. If the request names a model, such as one handed over by the weekly model-refresh check, include that named model even if it is newer than every model in the table.

Use only models included in an existing subscription, with no extra paid usage. Check that the provider's runner can use the effort we would run and record the exact native model selector.

Use the fixed benchmarks recorded for each role in `lib/roles.tsv` (lines starting `# bench`). Compare at the effort we would run: xhigh by default (review may use high), high as the floor, Opus at high. Prefer independent results at that effort. Do not use vendor launch figures as independent evidence.

If a score is missing, mark it UNKNOWN. Label a max-only score as max-only. Do not recommend a lower effort to save usage. If no fixed benchmark yet covers a new model, report that the comparison is waiting on independent scores rather than guessing.

## Output

Output only the roles that would change. For each, give the current chain, the proposed chain, and the fixed benchmark evidence with URLs.

If no role would change, say that no role would change.

## Apply

Apply only after Matt says yes. Do not apply from this review alone. Before editing, back up each file you touch.

1. Update the changed role in ws `~/agent-computer/lib/roles.tsv`, including its `why` text, and set every alias row of that role to the same chain and excluded families. Preserve each alias's job type.
2. Update the matching expectations in ws `~/agent-computer/tests/test-roles.sh` without weakening other checks.
3. Regenerate ws `~/.agents/routing.md` with `~/agent-computer/lib/gen-routing-md.sh > ~/.agents/routing.md`. If a new model needs a different native rex-agents mapping, update `lib/gen-routing-md.sh` first. If a new Antigravity model is not in `AGY_MODELS`, report that it cannot be generated yet rather than working around the allow-list.
4. Run ws `~/agent-computer/tests/test-roles.sh` and report the result.
