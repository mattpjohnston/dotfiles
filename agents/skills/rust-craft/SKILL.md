---
name: rust-craft
description: Build, debug, test, and review Rust crates, CLIs, TUIs, and async daemons using cargo, rustfmt, clippy, and nextest/cargo test. Use for ownership, API design, error handling, Tokio concurrency, unsafe invariants, and Cargo workspaces.
---

# Rust craft

Apply to the change at hand; repo instructions win.

## Toolchain and workspace hygiene

- Match the repo's Cargo workspace, MSRV, edition, and `[workspace.lints]` settings. Run `cargo fmt --check`, `cargo clippy --all-targets --all-features -- -D warnings`, and `cargo test` (or `cargo nextest run` when installed).
- Keep crate boundaries thin and acyclic (pure core crate free of I/O or TUI/CLI deps, thin adapter crates for providers, CLI, daemon, or TUI). Avoid pulling heavy crates or `default-features` when a narrow feature set suffices.

## Ownership, types, and API design

- Accept borrowed or generic inputs in public functions (`&str`, `&[T]`, `impl AsRef<Path>`, `impl Into<T>` when ownership is needed) rather than forcing callers to allocate `&String` or `&Vec<T>`. Return concrete types unless dynamic dispatch is required.
- Encode invariants in the type system: use newtypes for validated primitives or distinct IDs, enums instead of boolean flags, `NonEmpty`/`NonZero` types where zero/empty is illegal, and typestate only when state transitions are genuinely compile-time enforceable.
- Derive standard traits thoughtfully (`Debug`, `Clone`, `PartialEq`, `Eq`, `Hash`) and avoid leaking internal fields when an invariant must hold. Never clone blindly to silence the borrow checker without checking whether borrowing or restructuring ownership is simpler.
- Be explicit about integer conversions (`try_from`, `checked_*`, `saturating_*`) rather than truncating `as` casts, especially on lengths, offsets, timestamps, and network/file sizes.

## Errors, panics, and `unsafe`

- Use `thiserror` (typed error enums with `#[source]`/`#[from]`) in library crates and `anyhow` or `eyre` with `.context(...)` at binary/CLI/daemon boundaries. Preserve underlying error sources rather than stringifying early.
- Never use `.unwrap()`, `.expect()`, `panic!()`, or unchecked indexing (`slice[i]`) on untrusted, I/O, or fallible runtime paths. Reserve `expect("invariant reason")` for provable internal invariants or tests.
- Default to `#![forbid(unsafe_code)]` (or workspace `unsafe_code = "forbid"`). When FFI or low-level work strictly requires `unsafe`, isolate it in the smallest safe wrapper with a `// SAFETY:` comment proving every precondition and run Miri (`cargo +nightly miri test`) where applicable.

## Async, Tokio, and concurrency

- Never hold a `std::sync::Mutex` (or `RwLock`) guard across an `.await` point, and prefer `std::sync::Mutex` over `tokio::sync::Mutex` when locks are only held briefly across synchronous code.
- Never run blocking filesystem I/O, synchronous HTTP/DB clients, or heavy CPU loops directly on a Tokio worker thread; offload with `tokio::task::spawn_blocking` or dedicated threads.
- Audit every `tokio::select!` branch for cancellation safety (dropping an in-flight future mid-read can lose buffered data). Propagate shutdown cleanly with `CancellationToken` or bounded channels (`mpsc`/`watch`), bound task fan-out (`Semaphore` / `FuturesUnordered` limits), and await spawned tasks on shutdown instead of detaching leaks.

## Verification

- Write black-box E2E and external integration tests in `tests/` (compiled as external crates against the public API) using real temp directories, local sockets, or built CLI binaries (limit doubles to external network boundaries); avoid white-box `#[cfg(test)]` unit tests in `src/`. Put fast table or `proptest` suites for pure parsers, state machines, and codecs in `tests/` against their public API where invariants justify them.
- Run `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test` for the scope of the change; report exact commands and any skipped checks.

## Related

- [Rust API Guidelines](https://rust-lang.github.io/api-guidelines/) · [Effective Rust](https://www.lurklurk.org/effective-rust/) · [Tokio docs](https://tokio.rs/tokio/tutorial)
- Grounded in *Rust for Rustaceans*, *Effective Rust*, *Zero To Production In Rust*, and *The Rustonomicon*. Pair with `service-craft` when building networked services or daemons.
