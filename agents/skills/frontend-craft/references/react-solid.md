# React and Solid state

Both use JSX, but their execution and reactivity models differ. Do not translate React hooks mechanically into Solid.

## React gotchas

- Compute derived values during render and handle user actions in event handlers; use `useEffect` only to synchronize with external systems (with real dependencies and cleanup), never to copy props into state or mirror loader/query data.
- Add memoization (`useMemo`, `useCallback`, `React.memo`) only after measuring or when an integration requires stable identity. Do not blanket-wrap components.
- Fix missing cleanup surfaced by Strict Mode double-setup rather than disabling Strict Mode.

## Solid gotchas

- Components run once; reactive computations, not component rerenders, update the DOM.
- Read signal getters inside tracked scopes: a top-level `const total = count() * price()` freezes at initialization. Use a derived accessor or `createMemo` instead of syncing via `createEffect`.
- Keep props reactive by accessing `props.name` (or `splitProps`/`mergeProps`); destructuring props in the function signature freezes their values.
- Use `<Show>` and `<For>` where they preserve fine-grained updates, and `onCleanup` (not React's effect return value) for subscriptions and timers.
- Reads after an `await` boundary are not tracked by the original computation. Use Solid-specific Query and Testing Library adapters.

## Test the reactivity distinction

Test observable DOM output after mutating inputs. Render-only assertions miss frozen Solid props and stale React closures.

## Sources

- [React: You might not need an effect](https://react.dev/learn/you-might-not-need-an-effect) · [Solid: Intro to reactivity](https://docs.solidjs.com/concepts/intro-to-reactivity) · [Solid: Props](https://docs.solidjs.com/concepts/components/props)
