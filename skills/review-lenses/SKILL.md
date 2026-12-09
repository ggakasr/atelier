---
name: review-lenses
description: "Review a diff, branch, uncommitted changes, spec or document with ONE reviewer subagent by default, and with several independent lenses (adversarial, edge-case, verification-gap, spec-alignment, requirements-quality) only when risk is high. Atelier lenses are for spec alignment; for plain bug hunting prefer the built-in /code-review. Use when the user says review / soát / check this diff / review PR, or a work order sets review depth quick or thorough. Not for applying feedback from an earlier review (that is a change); never run uninvited on your own edits outside a work order."
---

# Review Lenses

Reviewers report what is real and never pad a review. **Zero findings is a valid result** for
every lens except adversarial, which re-checks before returning empty.

Delegation: each lens runs as a `reviewer` subagent with no prior context (sonnet, medium by
default; opus, high for thorough, security or RED work: override on the Agent call). The main
session triages.

## 1. Stage the content once

- Diff, branch or uncommitted work: write a unified diff to a temp file, including untracked
  files (`git diff <base>...HEAD`, or `git diff HEAD` plus `git ls-files --others --exclude-standard`).
- Pass **paths** to reviewers, never pasted content. Give the work order or ba-spec path only
  to the lenses that need it (spec-alignment, and edge-case for its late claims check).

## 2. Choose lenses

| Lens | File | Applies to |
|---|---|---|
| **spec-alignment** | [references/spec-alignment.md](references/spec-alignment.md) | code + a work order or ba-spec |
| **adversarial** | [references/adversarial.md](references/adversarial.md) | anything |
| **edge-case** | [references/edge-case.md](references/edge-case.md) | code, behavioural specs |
| **verification-gap** | [references/verification-gap.md](references/verification-gap.md) | code with behaviour change |
| **requirements-quality** | [references/requirements-quality.md](references/requirements-quality.md) | a ba-spec, work order or design-spec (tests the spec, not the code) |

- **Default: ONE reviewer.** spec-alignment when a work order or ba-spec exists, else adversarial.
  For bug hunting without a spec, `/code-review` (built in) is the better tool.
- **Several lenses only when risk is high**: RED part; auth, payment, data or permissions; a
  large diff (over ~300 lines); or the user asks. Then run all four code lenses in parallel, plus
  requirements-quality when a spec or work order is in scope. Security paths touched → also
  `security-logic` (its own skill).
- When the user names lenses, run exactly those.

Announce the plan in one line (content class, lenses), then launch every lens before reading
any result.

## 3. Reviewer brief (per lens)

```
You are a reviewer. Read <skill-dir>/references/<lens>.md completely and follow it.
Content under review: <absolute path to staged diff or document>.
<only for spec-alignment / edge-case:> Spec or claims file: <path> (edge-case: leave unread until its claims step).
Return ONLY your findings as text. Do not edit files, invoke skills or spawn subagents.
```

## 4. Finding shape (all lenses)

`location` (file:line, or section) · `problem` (one line) · `fix` (the concrete guard or
change) · `consequence` (what goes wrong if it ships) · plus any lens-specific fields.
Reviewers never assign severity; they lack the context to grade.

## 5. Triage

Follow [references/triage.md](references/triage.md): verify each finding at its location, give
one verdict (`high`, `medium`, `low`, `false`, `unsure`), group by shared root cause, and route
to **intent gap / plan flaw / patch / defer**. Record one row per finding in the work order's
`## Review triage` (or in the chat report when there is none). Overlap between lenses is signal:
keep both findings and note it.

Inspired by BMAD-METHOD's review lenses; rewritten for atelier.
