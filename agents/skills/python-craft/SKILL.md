---
name: python-craft
description: Build, debug, test, and review Python code using uv, ruff, ty, and pytest. Use for typing, configuration, async/HTTP services, error handling, data pipelines, and Python model-serving code.
---

# Python craft

Apply to the change at hand; repo instructions win.

## Toolchain

- Use **uv** for environments, dependencies, tools, and scripts (never pip, Poetry, or hand-managed venvs). Use **ruff** for lint and format, **ty** for types, and **pytest** for tests, matching `pyproject.toml` and the declared Python version.

## Typing, data models, and language traps

- Parse external config and payloads once at the boundary into concrete domain types (`dataclasses` with `frozen=True, slots=True`, `TypedDict`, or the repo's schema library) instead of passing raw dicts around. Fail early on invalid config without exposing credentials. Avoid `Any`, `# type: ignore`, or unvalidated casts without a scoped reason.
- Accept narrow read-only abstractions (`Sequence`, `Mapping`, `Iterable`, `Protocol`) in function parameters and return concrete types.
- Never use mutable default arguments (`def f(items=[]):` or `field(default=[])`) or shared mutable class attributes; use `None` or `field(default_factory=...)`. Watch for late-binding loop variables inside lambdas and closures.
- Never use `assert` for runtime input validation (`python -O` strips assertions). Use `is` and `is not` only for `None` and singletons, never for strings or integers.
- Use `Decimal` or integer minor units for money (never binary float). Use timezone-aware UTC timestamps for instants, with explicit serialization units and missing-value semantics.
- Avoid import-time I/O; guard executable scripts with `if __name__ == "__main__":` when imported. Beware exhausting single-pass generators or iterators twice.

## I/O, errors, and concurrency

- Own every external resource with `with`, `async with`, `contextlib.ExitStack`, or `AsyncExitStack` so files, pools, and locks close deterministically on error.
- Chain translated exceptions with `raise ... from err` (or `from None` when stripping sensitive internals at a boundary). Never silence failures with bare `except Exception: pass`, never catch `BaseException` routinely, and never swallow `asyncio.CancelledError`.
- Give HTTP and service calls explicit total deadlines plus library-specific connect, read, write, and pool timeouts. Reuse scoped HTTP clients on the active event loop.
- Do not retry inside interactive requests; move retryable work to a queue with one retry owner and stable idempotency keys.
- Use `asyncio.TaskGroup` for structured concurrency and `asyncio.Semaphore` to bound fan-out. Never run blocking HTTP, heavy disk I/O, `time.sleep`, or CPU-bound inference directly on an async event loop (`asyncio.to_thread` offloads blocking work, though thread cancellation does not stop it). Retain references to background tasks and await shutdown cleanup.
- Do not introduce Airflow, MLflow, pandas, or a web framework speculatively. Do not assume arbitrary Python packages run in Cloudflare Python Workers; verify runtime support or use a separate Python service.
- In Airflow DAGs, keep module imports free of network or DB calls and make tasks idempotent for retries and backfills. In model services, validate feature schema and order and load models at service lifetime.

## Verification

- Test black-box under `tests/` (`tests/e2e/`, `tests/integration/`) through public entry points, CLI subprocesses, or real local fixtures and storage (limit doubles to external boundaries; no tests inside `src/` and no importing private `_` internals), covering malformed input, timeouts, cancellation, duplicate work, and cleanup where relevant. Put fast black-box tests for pure parsers, codecs, or state machines under `tests/` via public APIs.
- Add a regression test for bug fixes when a practical local path exists; otherwise verify the closest observable behavior and disclose coverage gaps.
- Run the configured repo checks (`uv run ruff check .`, `uv run ruff format --check .`, `uv run ty check`, `uv run pytest`, plus e2e for web journeys) as scoped to the change; report exact commands and any absent tools.

## Related

- [uv](https://docs.astral.sh/uv/) · [pytest](https://docs.pytest.org/en/stable/) · [Python asyncio](https://docs.python.org/3/library/asyncio.html)
- Grounded in *Fluent Python*, *Effective Python*, and *Architecture Patterns with Python*. Pair with `service-craft` or `ml-craft` when relevant; core rules are self-contained here.
