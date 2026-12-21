# Product family direction

Build tools that let people understand what happened, pick up where they left off and decide what happens next. Make the first task excellent before connecting products. Share behaviour and evidence, not a compulsory shell, service or account. Write in each project's own voice. Keep outside inspirations out of product docs, names and public copy.

## What should survive a handoff?

A window is one view of the work. Closing it should not erase the evidence someone needs next. Start with one excellent task, then make its context portable. A person should be able to see what an agent saw, reproduce its decision and retain authority over what happens next. This is a design target, not a claim about what ships today.

| Product | Context to carry | Handoff to design for |
| --- | --- | --- |
| Baro | Host, sample pair, workload and gaps | From a spike on a chart to the same comparison in the terminal. |
| Pace | Account, provider, quota window, time and source | From a tray warning to the exact allowance and its trace. Never add overlapping reports as separate spend. |
| OAP | Run, worker, event position and pending decision | From background work to a human review with the diff and an explicit authorised action. |
| Cede | Host, workload, allocation, decision, time and authority | From an agent’s deferred request to the same evidence and permitted next action after reconnect. |
| Latis | Revision, rule, finding and supporting evidence | From a report to the matching plan step without relying on row order. |
| Cede | Host, workload ID, actor, boundary, policy and timestamps | From an admission refusal or cancellation to the exact receipt and next permitted action. |
| ProofRig | Scenario, fault schedule, probes, traces, invariant verdict and submission ID | From an incident trace in the arena to the BYOP starter workspace and offline container grade without leaking withheld schedules. |
| mattpjohnston.com | Published artifact, source, units and observation time | From an instrument to a readable explanation or shareable public record. Keep private reader details out of links. |

For each new workflow, test interruption, resumption and handoff. Does the next view show the same object? Can a reader tell an old sample from a current one? Can a script use the same facts without scraping pixels? Can the person responsible see who acted and what is still pending? Only persist or share context the user is entitled to retain.

## Websites and landing pages


- **Home:** give the visitor a concrete piece of work and a reason to care. Put the main action next to it. Leave room for an independent point of view rather than a catalogue of features.
- **Product:** show one complete interaction early. Follow a wide view with a close-up of the decision it supports. Use a genuine capture or clearly labelled demonstration, a short explanation and a useful next action. Do not imply an unavailable download or hide platform limitations.
- **Vision or writing:** state the problem in plain language. Follow one example from frustration to outcome. Explain what exists, the next ambition and its limits. Let the text breathe in a 50–65 character column. Photography, artwork and captions should advance the story.
- **Composition:** keep headlines human in scale and weight. Let the subject and the platform guide the palette and composition. Start with the actual content in the simplest layout that makes its hierarchy clear. Do not default to cream backgrounds, muted pastels, gradient washes or rows of rounded panels. A photograph, a specific observation or a thoughtful interaction can give a page personality without tinting the interface. If swapping the logo and headline makes the design fit an unrelated product, revisit the composition. Put colour and texture in original imagery, never behind critical readings. Use compact, high-contrast actions and quieter secondary links. No nested tiles.
- **Motion:** demonstrate a change the reader can explain. Offer pause or direct control, preserve a meaningful still and leave scrolling alone. Reframe the story for a phone instead of shrinking a desktop screenshot. Check keyboard focus, reduced motion, slow loading and the page without scripts.

## Shared decisions

**Keep the work in view.** The first glance answers one question. A row opens its evidence in place. Save persistent preferences for a separate, searchable settings surface. Show only connected sources in the workspace. Let people configure the rest in settings. Keep selection, scroll and keyboard focus when updates arrive. Follow the end of a log only if the reader was already there.

**Make a remote change as easy to inspect as a local one.** Keep source and age beside the reading. Retain the last useful sample on disconnect, label it stale and leave an actual gap in history. Never show a pending write as confirmed. Changing hosts must switch the label, chart and details together.

**Use the platform’s controls.** Inherit menus, focus rings, selection, shortcuts, type and window behaviour. Use a quiet vertical rail where navigation earns the space. Keep related settings in aligned rows with a hairline between them. Use distinct, small category icons for navigation. Leave the reading surface opaque. Glass is optional on window controls only.

**Set readings apart from language.** Use native sans for controls and prose, or Instrument Sans on the site. Paper Mono is the reference face for readings; bundle and ship self-hosted Paper Mono (and chosen web/app sans fonts with their licenses) inside every GUI, desktop app, embedded web UI and website so rendering does not depend on local font installation or external CDNs. Start at 400 for timestamps and units, 500 for the primary measurement. Reserve width for the longest value, align right and keep units with their numbers. Prefer the unslashed zero for measurements. Use a slash for mixed identifiers. No alternate spacing or coding ligatures in grids, diffs, paths or copyable output. Retain terminal and review-host font preferences.

**Spend colour on meaning.** Use neutral fills and a quiet selection. A small platform accent marks focus or a selected trace. Amber or coral needs both an exception and a written or symbolic cue. Preserve focus and the pace tick in forced colours. Keep healthy activity quiet.

**Preview the actual choice.** Show the same short trace and row in each appearance preview. Let the user scrub by mouse or keyboard. Move the cursor and readings immediately. A short fading trail shows direction; a ring marks a point. Stop on interruption, settling or hiding. Reduced motion gives the same sample and controls without either effect. Do not animate digits, reorder a pointer target or interpolate missing data.

## Studio craft standard & threat-model scoping

We are building a boutique software studio, not a ship-speed factory. Every product and venture is judged across eight axes: **Product** (clear, useful promise), **Experience** (complete, considered primary workflow), **Engineering** (simple, robust, maintainable), **Reliability** (failure, interruption, recovery), **Performance** (measured, not guessed), **Craft** (no detail you would hesitate to put your name on), **Agent readiness** (inspectable, scriptable, operable), and **Commercial readiness** (defensible claims, licences, dependencies, operating assumptions).

Keep review-and-fix loops running until a cross-model review returns clean, anchored to an explicit threat model and realistic failure boundary so reviews catch real defects instead of chasing contrived edge cases. Stop and escalate only if a finding fails twice (re-examine the premise), two consecutive rounds fail to shrink real findings or introduce regressions, or a fix demands an out-of-scope redesign.

## Technology and infrastructure

Match each layer to the best current stable technology rather than forcing one framework everywhere: Rust (Axum for HTTP backends, Tauri 2 + Solid 2.0 for cross-platform desktop apps and popovers, GPUI for native GPU workspaces, Ratatui for TUIs) for native desktop and systems tools; static `CGO_ENABLED=0` Go where single-binary control planes or parsers fit best; Astro on Cloudflare Workers for static and content sites; Solid 2.0 (not SolidStart) or TanStack Start (Solid or React) on Cloudflare Workers for interactive web applications; Hono for TypeScript APIs; Litestar for Python APIs; Cloudflare-native primitives (Workers, D1, R2, KV, Queues, Durable Objects) for cloud infrastructure. Keep major stack upgrades in dedicated, verifiable PRs separate from unrelated feature work.
