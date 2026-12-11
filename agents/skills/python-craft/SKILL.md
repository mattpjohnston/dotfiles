---
name: python-craft
description: Build, debug, test, and review Python code using uv, ruff, ty, and pytest. Use for typing, configuration, async/HTTP services, error handling, data pipelines, and Python model-serving code.
---

# Python craft

Apply to the change at hand; repo instructions win.

## Toolchain

- Use **uv** for environments, dependencies, tools, and scripts (never pip, Poetry, or hand-managed venvs). Use **ruff** for lint/format, **ty** for types, and **pytest** for tests, matching `pyproject.toml` and the declared Python version.

## Typing & boundary gotchas

- Parse external config and payloads once at the boundary into concrete domain types; fail early on invalid config without exposing credentials. Avoid `Any`, `# type: ignore`, or unvalidated casts without a scoped reason.
- Use timezone-aware timestamps for instants, with explicit serialization units and missing-value semantics.
- Avoid import-time I/O; guard executable scripts with `if __name__ == "__main__":` when imported.

## I/O, concurrency & runtime gotchas

- Give HTTP and service calls explicit total deadlines plus library-specific connect/read/write/pool timeouts. Reuse scoped HTTP clients/pools on the right event loop and close them deterministically.
- Do not retry inside interactive requests; move retryable work to a queue with one retry owner and stable idempotency keys.
- Use `asyncio.TaskGroup` (structured concurrency) when tasks share a lifecycle; never run blocking HTTP, heavy filesystem I/O, or CPU-bound inference directly on an async event loop. Remember thread cancellation does not stop the underlying work.
- Never catch `BaseException` routinely or swallow `CancelledError`. Retain references to background tasks and await shutdown cleanup.
- Do not introduce Airflow, MLflow, pandas, or a web framework speculatively. Do not assume arbitrary Python packages run in Cloudflare Python Workers; verify runtime support or use a separate Python service.
- In Airflow DAGs, keep module imports free of network/DB calls and make tasks idempotent for retries/backfills. In model services, validate feature schema/order and load models at service lifetime.

## Verification

- Test with real local fixtures/storage (limit doubles to external boundaries), covering malformed input, timeouts, cancellation, duplicate work, and cleanup where relevant.
- Add a regression test for bug fixes when a practical local path exists; otherwise verify the closest observable behavior and disclose coverage gaps.
- Run the configured repo checks (`uv run ruff check .`, `uv run ruff format --check .`, `uv run ty check`, `uv run pytest`, plus e2e for web journeys) as scoped to the change; report exact commands and any absent tools.

## Related

- [uv](https://docs.astral.sh/uv/) · [pytest](https://docs.pytest.org/en/stable/) · [Python asyncio](https://docs.python.org/3/library/asyncio.html)
- Pair with `service-craft` or `ml-craft` when relevant; core rules are self-contained here.
