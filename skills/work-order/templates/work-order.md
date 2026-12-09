---
title: <short title>
slug: <kebab-case-slug>
status: draft            # draft | ready | in-progress | in-review | done | blocked | dropped
route: full              # oneshot | full
review: quick            # none | quick | thorough
risk_tier: GREEN         # GREEN | YELLOW | RED
baseline_revision: <git rev-parse HEAD at start>
decision_log: docs/decision-log/<YYYY-MM-DD>-<slug>.md
specs: []                # e.g. docs/app-map/ba-spec-orders.md, docs/app-map/design-spec.md
---

# <Title>

## Intent (frozen after approval)

> <the user's request, verbatim>

Interpretation: <one line>

## Why

<the problem in one or two sentences>

## Capabilities

- **C-1** intent: <what, not how> · success: <observable check>
  - Independent test: <how C-1 alone can be demonstrated without the other capabilities>
- **C-2** intent: ... · success: ...
  - Independent test: ...

## Acceptance

- AC-1 (C-1): **Given** <state> **When** <action> **Then** <observable result>
- Or cite ba-spec IDs: `ba-spec-<x>.md#AC-3`

## Constraints

- <a constraint that rules something out>

## Non-goals

- <at least one thing this work will not do>

## Context (read first)

- `<path>` — <why>

## Tasks

<!-- Each task cites the ids it serves: FR-/SC- (ba-spec), AC-, C-. Optional [P] = parallel-safe (different files, no dependency on an unfinished task). Tasks appended later (sdd-converge) go at the end only, never renumber. Record decisions, not pasted code. -->

1. `<path>` — <concrete action> (serves: C-1, FR-001)
2. [P] `<path>` — <concrete action> (serves: C-2, AC-1, SC-001)

## Done when

<!-- Required. 3-5 checkable lines; each says how it is verified (command, test name, search or screenshot). -->

- [ ] <observable check> — verified by: `<command | test name | search | screenshot>`

Verification command(s): `<command>` — <what it proves>

## Open questions / Assumptions

- <question or assumption, with the default taken if YELLOW>

## Change log

<!-- Append-only. One entry per amendment: trigger, what changed, what to keep. -->

## Review triage

<!-- One row per finding: lens | location | verdict | route | evidence -->
