# OpenCode agent scope

Models and effort are native bindings in ~/.config/opencode/opencode.json and its agents directory. This guide does not retype those pins or claim Markdown routes the client. Preserve them unless changing routing is requested.

- build is the default implementer: edit, run applicable checks and deliver the verified outcome. It can handle ordinary decisions; a plan agent is not a compulsory stage.
- plan is available for material ambiguity, architecture/tradeoffs, acceptance criteria or a bounded judgment question. Switch or delegate only when the benefit exceeds another handoff.
- explore is for a bounded read-only question such as tracing files/symbols. Do trivial lookups directly. Read-only role names do not establish a filesystem sandbox.
- general is for separable multi-step work with a concise returned artifact. It cannot launch subagents; do not design a nested workflow that assumes it can.
- reviewer is for consequential correctness/security/migration/concurrency/API uncertainty, not every edit or repeated style review. Check whether its model family actually differs from the doer before calling it independent.

Give boundaries, invariants and acceptance evidence. Inspect returned artifacts and integrate on a known revision. Avoid unnecessary fan-out, full-history forks and repeated planning. Shared account allowances do not reset when switching clients. Do not enable paid overflow or push without authorization.
