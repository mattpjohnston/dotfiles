---
name: go-craft
description: Build, debug, test, and review Go packages, CLIs, and services using go test, go vet, and golangci-lint. Use for interfaces, error handling, context cancellation, goroutines, channels, slices, and race-free concurrency.
---

# Go craft

Apply to the change at hand; repo instructions win.

## Toolchain and package structure

- Follow the repo's Go version, `go.mod`, and linter configuration. Run `gofmt -l .`, `go vet ./...`, `golangci-lint run`, and `go test -race ./...` as scoped to the change.
- Organize packages by domain capability, not Java-style `models`/`controllers`/`utils` layers. Keep exported APIs small and make the zero value of structs useful where practical.

## Interfaces, values, and language traps

- Define small interfaces on the consumer side (often one or two methods) and return concrete struct types from constructors and functions. Never invent a preemptive interface with a single implementation.
- Beware slice header aliasing and shared backing arrays: `append` on a subslice can overwrite the parent slice unless using full slice expressions (`s[:n:n]`) or `slices.Clone`; preallocate with `make([]T, 0, n)` when size is known, and distinguish `nil` vs empty slices at JSON/API boundaries.
- Beware `defer` traps: `defer` arguments evaluate immediately (not at function exit), `defer` runs at function return rather than loop iteration end (extract a helper for per-iteration cleanup), and closing writable files must check `f.Close()` errors rather than ignoring them.
- Beware typed-nil interfaces (`var err *MyErr = nil; return err` as `error` is non-nil!), copying values containing `sync.Mutex` or `sync.WaitGroup`, and non-deterministic map iteration order.

## Errors and `context.Context`

- Pass `ctx context.Context` as the first parameter (never store a `Context` in a struct) and thread it through every I/O, DB, and subprocess call. Always `defer cancel()` after `context.WithTimeout` or `context.WithCancel`.
- Handle every error once: either wrap and return (`fmt.Errorf("load config %s: %w", path, err)`) or log and handle at the top boundary, never log and return the same error.
- Inspect errors with `errors.Is` and `errors.As` (never `==` or bare type assertions on wrapped errors). Never use `panic` for normal control flow or runtime I/O failures.

## Concurrency and lifecycle ownership

- Never start a goroutine without knowing how and when it stops. Use `errgroup.WithContext` (with `SetLimit` to bound fan-out) or explicit `sync.WaitGroup` + `ctx.Done()` cancellation so goroutines cannot leak on early return or error.
- Only the sender closes a channel (closing on the receiver or closing twice panics). Prefer `sync.Mutex` or `atomic` for simple shared state and channels for ownership transfer or coordination.
- Bound HTTP servers and clients explicitly (`http.Client{Timeout: ...}`, custom `Transport` timeouts, `ReadHeaderTimeout`/`IdleTimeout` on `http.Server`), and always drain and close `resp.Body` so keep-alive connections are reused.

## Verification

- Test black-box through external packages (`package <name>_test`). Use table-driven subtests (`t.Run`, `t.Helper()`) for exported rules, real local state (`t.TempDir()`, `t.Cleanup()`) or `httptest.NewServer` for integrations, and the built binary for wiring and critical journeys.
- Always run `go test -race ./...` on concurrent code, plus `go vet ./...` and `golangci-lint run` when configured; report exact commands and outcomes.

## Related

- [Effective Go](https://go.dev/doc/effective_go) · [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments) · [Google Go Style Guide](https://google.github.io/styleguide/go/)
- Grounded in *100 Go Mistakes and How to Avoid Them*, *Effective Go*, and the Google/Uber Go style guides. Pair with `service-craft` for networked services.
