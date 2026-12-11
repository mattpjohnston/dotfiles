---
name: sci-data-craft
description: Build, debug, and review numerical, scientific computing, and analytical data workflows using NumPy, SciPy, Polars, DuckDB, and PyArrow. Use for floating-point stability, vectorized shapes, physical units, columnar pipelines, and statistical rigor.
disable-model-invocation: true
---

# Scientific and data craft

Apply to the change at hand; repo instructions win.

## Floating-point and numerical stability

- Never compare floating-point values with exact `==` unless checking exact integer-valued or bit-identical outputs; use `math.isclose` or `np.allclose` with explicit `rtol` and `atol` justified by the problem scale.
- Guard against catastrophic cancellation, overflow, and underflow: use `logsumexp`, `log1p`/`expm1`, Welford/Kahan or `math.fsum` for sensitive reductions, and solve linear systems (`scipy.linalg.solve` / QR / SVD) instead of forming explicit matrix inverses (`inv(A) @ b`).
- Treat `NaN` and `Inf` as silent data-corruption hazards: check inputs and outputs explicitly (`np.isfinite`), know how `NaN` behaves in comparisons, sorts, joins, and reductions, and never silently drop `NaN`s without logging or accounting for missingness.

## Shapes, units, and vectorization

- Assert array shapes, dtypes, and axis semantics at function boundaries so silent NumPy broadcasting (such as `(n, 1) + (n,)` producing `(n, n)`) cannot pass undetected.
- Make physical units, coordinate frames, reference epochs, and sign conventions explicit in names, schemas, or types; never mix degrees/radians, UTC/TT/TAI, or SI/imperial implicitly.
- Vectorize numerical hot loops in NumPy/SciPy/Polars before reaching for native extensions; when bridging numeric buffers across Python, Rust/WASM, or Web Workers, use contiguous typed arrays (`Float64Array`, Arrow, `Transferable`) rather than JSON arrays of floats.

## Columnar pipelines (Polars, DuckDB, PyArrow)

- Prefer Polars lazy pipelines (`scan_parquet` / `LazyFrame`) and DuckDB Parquet queries so projection and predicate pushdown prune columns and row groups before loading memory.
- Specify explicit schemas, null semantics, and join validation (`validate="1:1"` or `"m:1"`) on tabular merges so accidental key duplication fails loudly.
- Keep raw ingested datasets immutable; write derived artifacts to Parquet with deterministic sort order, schema metadata, and provenance (source version, code revision, parameters).

## Statistical rigor and verification

- Report effect sizes and uncertainty intervals alongside p-values; apply multiple-testing correction (Benjamini-Hochberg FDR or Bonferroni) whenever scanning many hypotheses, and distinguish exploratory sweeps from confirmatory tests.
- Verify numerical code with analytical solutions, finite-difference gradient checks, conservation or symmetry invariants, and property tests (`hypothesis`) on edge scales (zeros, tiny/huge magnitudes, degenerate inputs) rather than only checking that code runs without error.
- Run the repo's relevant tests and linters (`uv run pytest`, `uv run ruff check .`, `uv run ty check`) and report exact commands, dataset/fixture scope, and tolerances.

## Related

- [Goldberg: What Every Computer Scientist Should Know About Floating-Point Arithmetic](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html) · [Polars User Guide](https://docs.pola.rs/) · [DuckDB Docs](https://duckdb.org/docs/)
- Pair with `python-craft`, `ml-craft`, or `sql-craft` when relevant.
