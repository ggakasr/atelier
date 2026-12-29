# NOTICE

Atelier combines material and ideas from the projects below. This file keeps their
license notices and credits.

## 1. ai-simple (text copied and adapted)

- Source: ai-simple by Long (Long-Forfun), reference commit `eeb1b66` (2026-08-18).
- What atelier copies: the skills `ba-flow-logic`, `ui-design-logic`, `ui-ux-triage` and
  `security-logic` (SKILL.md, references, templates, `*-verify.sh`, `ui-lane.sh`,
  `finding-parser.awk`); the Vietnamese core text in `atelier-core` (taken from
  `ai-simple-product-dev`); `methodology/` 01-08, 11, 12, 14 and 15; the `router` agent body (from
  `context-router`); the project-template `CLAUDE.md` (from `CLAUDE.tiny.md.template`) and
  `ADR-template.md`; and `hooks/git-guard.js` (a node port of `pretooluse-git-guard.sh`; `hooks/git-guard.sh` is now only a 2-line shim that runs it).
- Upstream baseline update (2026-12-09): upstream is now github.com/Long-Forfun/ai-simple-framework-for-coding,
  reviewed up to `92c69cd` (v1.34.0, 2026-12-06). For the four skills above, atelier ported (rewritten in
  its own words, compactly) the v1.26.0 BA and UI/UX v2 rules from commit `c6f89da` (source-labelled facts,
  the "do not fill gaps yourself" rules, quantity dictionary, "decided" ledger, spec format 2 with its
  opt-in gate checks) and the portability fixes `88b29e8` (`triage-verify.sh`, no here-string) and `a949fc7`
  (`--staged` skips deleted specs), plus the v1.24.0 hidden-character and read-in-content rule for
  `security-logic`. Not ported: v1.25 (CLI `update` merge), v1.27 onward (role agents, team log, company
  layer, `ui-fingerprint`), and the later UI references `09-lam-cho-dep`, `10-bo-component` and
  `11-soat-thiet-ke` (atelier's own `09`/`10` are different files).
- Upstream update (2026-12-29): reviewed up to `f87d3d7` (v1.42.0, 2026-12-19). Upstream rewrote its git history, so
  `92c69cd` can no longer be compared with it. Copied and adapted: `skills/ui-design-logic/ui-fingerprint.js` (from
  `lib/ui-fingerprint.js`; limits changed to atelier's own reference 04, Tailwind v4 names added). Rewritten and
  condensed: `ui-design-logic` 13 (from upstream 09, 11, 12), 14 (from upstream 14), `security-logic` 04 (from §11 of
  its SKILL.md) and the "check before text rule" note in methodology 07. Not ported: the agent team and its new roles, the
  HTML approval page, the touch/mouse/keyboard matrix, the background-agent watcher, client separation, `lan-ban` and
  `source-vet-verify.sh`.
- Atelier changes: merged skill descriptions (including trigger and handoff wording from the
  user's earlier local copies), English "Atelier notes" blocks, slimming, and removal of
  CLI-dependent parts. Removed: evals, Codex agent files, `research/`, the Node CLI, CI, and
  the large hook template.

```
MIT License

Copyright (c) 2026 Long (Long-Forfun)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Ideas that ai-simple credits (passed on here)

ai-simple's own NOTICE says that some of its rules are rewritten ideas, not copied text, from:

| Code | Project | License | What it inspired |
|---|---|---|---|
| `PT-*` | Ponytail, github.com/DietrichGebert/ponytail | MIT | The anti-over-engineering decision ladder, the do-not-cut guardrails, and debt markers with an upgrade condition (methodology 15) |
| `HM-*` | Hallmark, github.com/Nutlope/hallmark | MIT | Universal anti-AI-slop UI gates (ui-design-logic 06 §2 and 02/03/04) |
| `IMP-*` | Impeccable, github.com/pbakaus/impeccable | Apache-2.0 | Undeclared-token gate, semantic HTML, browser surfaces, audience-based screen type, transform/opacity-only motion (ui-design-logic 01 §7, 04); default rejections and rewriting copy by function (13 §4, 14 §2) |
| `TS-*` | taste-skill, github.com/leonxlnx/taste-skill, Copyright (c) 2026 Leonxlnx | MIT | One component system per app, signs of machine-written copy, facts before voice (ui-design-logic 13 §3, 14 §3 and §4) |
| `ADS-*` | Apple Design Skill, github.com/dickwu/apple-design-skill | MIT | Screen thesis, one point of emphasis, personality review, generic-plan test (ui-design-logic 13 §2 and §5) |
| `FCL-*` | Flutter Component Library, fluttercomponentlibrary.com | commercial, nothing copied | One focal point per screen, even card grids (ui-design-logic 13 §3) |

### Ideas that atelier added to `ui-design-logic` (no text copied)

| Project | License | What it inspired |
|---|---|---|
| IBM Carbon Design System, github.com/carbon-design-system/carbon-website | Apache-2.0 | Table, filter and form behaviour (03 §7 to §10, 06 §2) |
| Ant Design, github.com/ant-design/ant-design | MIT | List layout, pagination and choice of input control (03 §7, §10, 06 §2) |

## 2. BMAD-METHOD (ideas only, no text copied)

- Source: BMAD-METHOD by BMad Code, LLC, reference commit `bda3c59` (2026-10-06).
- Atelier's `review-lenses`, `decision-log`, `work-order`, `course-correct` and `elicit` skills
  are **inspired by BMAD-METHOD**. They rewrite these ideas in atelier's own words: review
  lenses (adversarial, edge-case hunter, verification-gap, "zero findings is valid"), the
  append-only per-run memory log plus addendum, build route selection and review depth, the
  spec kernel as a handoff contract, the correct-course checklist, and the elicitation method
  menu. No BMAD scripts, runtime, templates or prose are included.
- **Trademark disclaimer:** BMad™, BMad Method™ and BMad Core™ (all casings and variations,
  including BMAD, bmad and BMAD-METHOD) are trademarks of BMad Code, LLC. Atelier is not
  affiliated with or endorsed by BMad Code, LLC. The name appears here only to attribute the
  source of ideas, and atelier uses none of these marks in any skill, agent, folder or title.

```
MIT License

Copyright (c) 2025 BMad Code, LLC

This project incorporates contributions from the open source community.
See [CONTRIBUTORS.md](CONTRIBUTORS.md) for contributor attribution.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

TRADEMARK NOTICE:
BMad™, BMad Method™, and BMad Core™ are trademarks of BMad Code, LLC, covering all
casings and variations (including BMAD, bmad, BMadMethod, BMAD-METHOD, etc.). The use of
these trademarks in this software does not grant any rights to use the trademarks
for any other purpose. See [TRADEMARK.md](TRADEMARK.md) for detailed guidelines.
```

## 2b. mattpocock/skills (MIT) (text copied and adapted)

- Source: https://github.com/mattpocock/skills, reference commit
  `5beb35b040e3de97e54fa9e386d7e42d15c295c2`.
- What atelier copies: the skills `diagnosing-bugs` (with `scripts/hitl-loop.template.sh`),
  `tdd` (with `mocking.md` and `tests.md`), `pr` and `handoff`. Each folder carries its own
  `LICENSE-mattpocock.md`.
- Atelier changes: an English "Atelier notes" block under the frontmatter, rewritten
  `description:` lines, removal of `disable-model-invocation: true` (handoff), and removal of
  the Codex `agents/openai.yaml` files. The skill bodies are unchanged.
- `pr` also keeps its credit to Dex Horthy's `show-me` skill (Humanlayer); see
  `skills/pr/CREDITS.md`.
- Copyright line from the upstream license: `Copyright (c) 2026 Matt Pocock` (MIT License,
  full text in each `skills/<name>/LICENSE-mattpocock.md`).

## 2c. github/spec-kit (MIT) (adapted and rewritten)

- Source: https://github.com/github/spec-kit
- What atelier adapts: the spec-first workflow behind the skills `sdd-specify`, `sdd-clarify`,
  `sdd-plan`, `sdd-checklist`, `sdd-tasks`, `sdd-analyze`, `sdd-implement`, `sdd-converge`,
  `sdd-constitution`, `sdd-bug` and `sdd-assess`.
- Atelier changes: rewritten as Claude Code skills with new `description:` lines, atelier
  routing and the builder delegation rule; not verbatim copies.
- Copyright line from the upstream license: `Copyright GitHub, Inc.` (MIT License).

## 3. Atelier

Atelier's own content (README, the new skills, agents, installers, templates) is © 2026
ggakasr under the MIT License in `LICENSE`.
