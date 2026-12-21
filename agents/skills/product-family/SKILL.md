---
name: product-family
description: Apply Matt's product direction to original apps, websites, landing pages and design reviews. Use for a family sweep, parity redesign, website study, or vision and roadmap review across Baro, Pace, OAP, Cede, ProofRig, Latis and mattpjohnston.com.
---

# Product family

Read [direction](references/direction.md) and the current project's section in [projects](references/projects.md). Read the repo instructions, README, existing design decisions and roadmap before proposing changes. Local constraints win. If a proposal would change a decision, call it out, do not silently replace it. For new products identify the first task, evidence and handoff yourself.

Use only the requested mode. Routine work applies the direction to the task at hand; it does not trigger a broad redesign. The examples in `~/repos/instrument-study/` are optional local prototypes, not components or a design mandate. Never introduce a build dependency on them.

## Family sweep: read-only by default

1. Check branch, dirty files and active ownership. Use existing scope and budget. Do not interrupt another task, edit a shared checkout, launch agents or change issues. Identify the actual planning source, including issues if accessible. Don't invent plans or assume an absent file means absent work.
2. Follow one representative journey on the current build as far as practical. Record the user's question, first useful answer, deeper evidence, interruption and next action. Record paths, screenshots or commands. Distinguish observed behaviour, documented claims and untested hypotheses.
3. Compare outcomes across applicable surfaces: first use, compact view, detail, remote or stale state, keyboard, accessibility, human and machine output, website promises. Use **verified / partial / missing / unverified / not applicable**. Parity means completing the same supported task with the same facts and permissions; not copying a GUI into a CLI. Don't add surfaces to fill cells.
4. Scrutinise the project against the studio's eight quality axes (Product, Experience, Engineering, Reliability, Performance, Craft, Agent readiness, Commercial readiness) anchored to an explicit threat model and realistic failure boundary so reviews target real defects rather than synthetic edge cases.
5. Return a short decision brief: one sentence of product intent; what to preserve; the evidence table; at most three gaps ranked by user impact. Map each to an existing issue or milestone, or mark it new. Propose **now / next / later**, naming the smallest complete change, dependency, acceptance check and non-goal for each. Show proposed edits to the existing vision and roadmap and identify duplicated or contradicted commitments. No made-up deadlines, releases or support claims.
6. Stop for a decision before implementation unless explicitly authorised. For a multi-project review, one owner reconciles the briefs, naming dependencies and shared questions once. Never trade away a product's primary task for visual uniformity.

## Website study

Use the mattpjohnston.com brief for the personal site. For a product page, demonstrate the product's real handoff instead. Capture the current page, prototype one direction in an isolated local preview, and provide desktop and phone captures plus the path to try it. Keep the live site and unrelated work unchanged. A study is not deployment approval.

## Approved implementation

Implement one agreed end-to-end change in the owning repo. Preserve the baseline for comparison. Update the existing decision records and planning source only within the agreed scope. Test the task, not just the screenshot: real data or clearly identified fixtures, empty and failure states, narrow widths, focus and reduced motion, no-JS reading where relevant. Compare performance before and after. Run repo gates, report exact checks and remaining gaps, and leave release decisions to the owner. Capture durable project-specific exceptions in the repo, not in chat history.
