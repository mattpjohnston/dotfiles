---
name: agent-desktop
description: Observe and operate native macOS desktop applications through the OS Accessibility tree using the agent-desktop CLI (snapshot and ref clicks, typing, window management, screenshots). Use only when an app lacks a CLI, API, or browser interface.
disable-model-invocation: true
---

# Desktop automation (`agent-desktop`)

Use `agent-desktop` only for native desktop apps without a CLI, API, or browser interface. For Chrome or web content, use `playwright-browser` (`playwright-cli`) instead.

## Built-in guides

Before the first action in a session, read the binary-compiled guides:
```bash
agent-desktop skills get desktop
agent-desktop skills get platform
```

## Core loop

1. Run `agent-desktop list-windows` or `agent-desktop list-apps` to locate the target window.
2. Run `agent-desktop snapshot --app "<App>"` or `agent-desktop find` to obtain `@ref` IDs.
3. Act on refs (`click`, `type`, `set-value`, `press`, `select`, `scroll`), then run `snapshot` or `get` again to verify. macOS Accessibility success alone does not prove the app updated its state.
4. Ref actions run headless by default. Pass `--headed` only when physical pointer or focus input is required (double-click, hover, drag).
5. First-time macOS setup requires granting Accessibility permission (and Screen Recording permission for `screenshot`) to your terminal or Rex host in System Settings.
