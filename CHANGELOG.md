# Changelog

Format follows Keep a Changelog. Versions follow the `VERSION` file.

## [Unreleased]

### Added
- `project-template/.claude/settings.json` (denies reading `.env` files, asks before `git push`) and
  `project-template/scripts/check.cjs` (all project checks in one command), with `scripts/selftest-project-template.js`.
- `scripts/eval-skills.js` and `evals/`: run the same task with a skill and as a plain request, and compare score and
  cost. Six cases cover `diagnosing-bugs`, `review-lenses` and `security-logic`. Nothing runs without `--run`, which uses
  your own Claude usage.
- `scripts/check-links.js`: fails on broken links, missing `references/` files and methodology text that points to
  ai-simple tooling atelier does not ship.
- Global rule for corrections: fix the mistake, find and fix every copy of it, then propose one guard: a test, lint or
  script if one can catch it, a text rule only otherwise (`global/CLAUDE.md`, methodology 07).
- Global rule for plans with 4+ steps: check dependencies first and say what will run in parallel, or why nothing will.
- `ui-design-logic`: rules for how tables, filters and forms behave and which input control to use (03 §7 to §10), with
  matching checks in 06 §2. Ideas from IBM Carbon and Ant Design, rewritten.
- Global rule: load the matching skill before starting. It now also names `elicit`, `sdd-assess` and `sdd-converge`,
  which Claude missed in a 15-request test because long skill lists cut their descriptions.
- `ui-design-logic` 13 (choose a visual direction, test it against generic defaults, list of looks to reject) and 14 (buttons,
  errors, five kinds of empty state, signs of machine-written Vietnamese), linked from the pipeline, the QA checklist and
  the design-spec template. Condensed from ai-simple v1.42.0.
- `skills/ui-design-logic/ui-fingerprint.js`: measures the AI look of a UI folder before and after a redesign. A report, not a gate.
- `security-logic` 04: read an outside repo, skill or plugin before using it, grade it green, yellow or red at a pinned
  commit, and do not treat stars or install counts as evidence. `global/CLAUDE.md` points to it.
- Two eval cases for `ui-design-logic`, which had none. Review cases can now give a decoy its own `match`.
- `ui-design-logic`: a stop before any big visual change (2–3 looks shown as images, then wait; "do them all" is not a pick),
  a check that people can predict what the main button does, a proof section in the final report, more pattern galleries,
  and plain CSS counting in `ui-fingerprint.js`.
- Global rule: `ui-design-logic` also covers improving, restyling and auditing an existing UI, and is loaded again for each
  new round of visual work. `system-audit` now points interface-only audits to it.

### Changed
- `personal/` is now a local, git-ignored folder (only its README is tracked). The installers still read it.
- Delegation: the main session works directly by default and uses a subagent for parallel pieces, long output or a
  fresh-eyes review. Replaces the "foreman rule" with its ~5-call quota in `global/CLAUDE.md`, `atelier-core`,
  `work-order` and the notes in `tdd`, `diagnosing-bugs`, `pr` and `handoff`.
- `global/CLAUDE.md` rewritten: about 940 tokens instead of 1,900. New: stay inside the request, test once then run the
  full suite once, report what failed or was assumed or not tested, check a subagent's claims. A question gets an
  answer, not an edit, moved up from `atelier-core`. Details that live in a skill (agent models, escalation, reframe
  steps) are now only there.
- `hooks/wire.js`: new `retire` mode. Every installer run drops the `settings.json` entries of hooks atelier no longer
  ships (backup first, your own hooks and any hook file you edited kept), so deleted hook files leave no failing entries. Covered by the new
  `scripts/selftest-wire.js`.
- Methodology files 01 to 04, 06, 08, 11, 12, 14 and 15 no longer send you to commands, templates and principles that
  atelier does not ship (`/fl`, `/audit`, `/learn`, `templates/*.template`, principles 09, 10 and 13). 08, 12, 14 and
  15 open with what atelier really ships: 14 used to say secret scanning was enforced, which is true only upstream.
- Builders start at low effort when a check can fail the result, and go up one step only when it does (`atelier-core`
  matrix, `work-order`, `builder`).
- `ui-ux-triage`, `ui-design-logic`, `ba-flow-logic` and `security-logic` load 4,600 to 4,900 tokens each instead of
  7,100 to 11,500, so nothing is cut when a long session is compacted. Every upstream line is still there: the moved
  sections are in `references/` under their old numbers. `atelier-core` drops under 5,000 the same way.
- `scripts/measure-footprint.js --check` fails when a `SKILL.md` passes about 5,000 tokens.
- `hooks/git-guard.js` rewritten on the quote-aware parser it now shares with danger-guard (`hooks/shell-parse.js`).
  Comments and heredoc text are skipped, so an apostrophe in a comment no longer hides the next command. Now allowed: `stash list/show`,
  `restore --staged`, `reset HEAD <path>`. Now denied: `checkout .`, `checkout -f`, `checkout <commit> <path>`, `checkout <folder>`,
  `switch --discard-changes`, `clean -f`, `worktree remove --force`, a forced push, `rm -rf .git`, and any of these inside
  `bash -c`. It needs `shell-parse.js` in the same folder.
- `hooks/pre-tool-guard.js` shows an error when one of its guards crashes, instead of quietly letting everything through.
- `hooks/giveup-guard.js` no longer blocks finished replies: "out of scope", "impossible", "not possible" and their
  Vietnamese forms are dropped, "too complex" counts only with a sign of stopping, and a reply that reports finished
  work or offers a way forward passes.

### Removed
- `hooks/foreman-nudge.js` and its `.sh` shim.
- `hooks/skill-router.js`, `hooks/skill-gap.js` and its shim, `scripts/eval-router.js` and `extras/sdd/router-rules.json`.
  Claude Code already lists every installed skill with its description, and the keyword list often named the wrong one.
  `~/.atelier/router-rules.json` is no longer read; you can delete it.
- The project-specific skill that was tracked in `personal/`. **Upgrade note:** re-running the installer backs up and
  deletes its installed copy unless you first copy it back into `personal/` (see `personal/README.md`).

## [0.2.0] - 2026-12-21

### Added
- `extras/sdd/`: moved 10 rarely used `sdd-*` skills out of default `skills/` (keeping `sdd-converge` in core because `work-order` links to it), with opt-in `-WithSdd` / `--with-sdd` installer flags, `extras/sdd/README.md`, and `extras/sdd/router-rules.json`.
- `hooks/skill-router.js`: weekly report and weekly planning keywords for `decision-log` (`báo cáo tuần`, `lên kế hoạch tuần`, `weekly report`, guarded against hijacking `thêm tính năng báo cáo tuần`), plus optional local rules loaded from `~/.atelier/router-rules.json` (JSON regexes, no code execution; override with `ATELIER_ROUTER_LOCAL`).
- `hooks/pre-tool-guard.js`: single PreToolUse dispatcher running `git-guard.js` and `danger-guard.js` in one Node process (~50% lower spawn overhead per Bash/PowerShell call on Windows).
- `hooks/giveup-guard.js` and `hooks/skill-gap.js`: pure Node ports (with 2-line `.sh` shims kept for legacy `settings.json` entries). Plugin `hooks/hooks.json` now uses pure `node` exec form for all hooks (no `sh` dependency on Windows).
- `scripts/eval-router.js`: EN/VN routing accuracy and anti-hijack eval harness.
- `scripts/measure-footprint.js`: baseline token/character footprint report with `--check` budget gates.
- `scripts/verify-all.js`: cross-platform Node runner covering syntax checks, `VERSION` vs `plugin.json` parity, all hook self-tests, router eval, footprint check, and bash lint/selftests when available.
- `scripts/analyze-agents.js`: read-only local analyzer summarizing `general-purpose` vs custom agent usage from `~/.claude/projects`.
- `adapters/README.md` and opt-in `-SyncAgents` / `--sync-agents` (plus `-AgentsHome` / `--agents-home`) installer flags to mirror installed skills to `~/.agents/skills/` using a separate SHA-256 manifest so local edits (e.g. Codex-adapted copies) are kept with `.atelier-new`.
- CI runs `scripts/selftest-weekly-report.sh`, `node scripts/verify-all.js` (including version parity, `eval-router.js`, `measure-footprint.js --check`, and all Node hook self-tests).

### Changed
- Trimmed long skill descriptions (`decision-log`, `review-lenses`, `atelier-core`) and removed the `sdd-*` lane line from `global/CLAUDE.md` to reduce per-session baseline tokens.
- Moved personal/external skill routing rules (`ban-tin-tuan`, `quet-zalo-ban-tin`, `editorial-workflow`, `dataviz`, `deep-research`, `xlsx`, `pdf`, `pptx`, `docx`, `week-usage`, `mkn-xu-ly-task`) out of core `hooks/skill-router.js` into optional `~/.atelier/router-rules.json`.
- `hooks/wire.js` migrates separate `git-guard.js` / `danger-guard.js` entries into `pre-tool-guard.js`, and migrates `giveup-guard.sh` / `skill-gap.sh` to `.js` in place.
- `.gitignore` now excludes `reports/` and `research_notes/` to keep local personal reports out of public commits.
- Refined `agents/*.md` descriptions to reduce unnecessary fallback to `general-purpose`.
- Updated `README.md`, `hooks/README.md`, and `docs/work-orders/2026-12-09-batch-1-plumbing.md` status.

### Prior changes included in 0.2.0
- decision-log: the weekly report now covers several projects (list in `~/.atelier/projects.txt`, `--add-project` /
  `--remove-project` / `--list-projects`) with a summary table. New planning lines `task planned` / `task blocked` /
  `task closed` feed Kế hoạch tuần tới, Bị chặn and Tồn từ tuần trước. Default window is the last full ISO week
  (`--week` / `--this-week` / `--since`). `--save` writes `~/.atelier/weekly/<YYYY>-W<NN>.md` and adds the line
  "Tuần trước kế hoạch X việc, xong Y".
- `hooks/danger-guard.js` (PreToolUse, Bash and PowerShell): denies recursive deletes of drive roots, `/`, home
  directories and system folders, mkfs/format/dd on disks, diskpart clean, Clear-Disk, Format-Volume, the fork bomb and
  `chmod -R 777 /`. Project folders (node_modules, build, dist) stay allowed. Registered by `wire.js` (idempotent),
  `hooks.json` and CI.
- Verify-before-done rule in `agents/builder.md`, referenced from `work-order` (unproven claims are reported as
  "unverified"). Browser verification guidance with token discipline (text over screenshots, localhost only, no real
  credentials) in `work-order` and `ui-ux-triage`.
- Plugin packaging (additive; `install.sh` / `install.ps1` unchanged): `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` (marketplace `atelier-marketplace`, plugin `atelier`, source `./`), skills and
  agents from their default folders, hooks in `hooks/hooks.json` through `${CLAUDE_PLUGIN_ROOT}` (exec form for the
  node hooks). Not in the plugin: the `global/CLAUDE.md` block, `personal/`, `skill-gap`. README explains plugin vs
  installers and warns against using both on one `~/.claude` (every skill and hook would load twice).
  `claude plugin validate .` passes.
- Weekly report: `skills/decision-log/weekly-report.sh --since <date> [repo-dir ...]` builds a read-only Markdown
  report from git history, decision-log entries and newly ticked `tasks.md` items; `decision-log/SKILL.md` adds the
  `event | task closed: <name> | <result, how verified>` convention it reads. `scripts/selftest-weekly-report.sh`
  covers it.
- `ui-design-logic` reference 09 (modern web platform): Baseline fallback policy, legacy-to-modern table,
  shadcn-wins conflict rule, anti-patterns; pointer in SKILL.md and skill-router keywords. Ideas inspired by
  GoogleChrome/modern-web-guidance (CC-BY 4.0 guides, Apache-2.0 code); wording is original.
  Optional live lookup via `skills/ui-design-logic/modern-web.sh` (search / retrieve / advisory scan, `--strict`
  opt-in gate): wraps `npx modern-web-guidance@1.0.0` with telemetry forced off, untrusted-output fence,
  no install/update/set-*, skip-with-exit-0 without node>=22. Offline `--self-test` wired into CI.
- `ui-design-logic` reference 10 (AUDIT-EXISTING lane): report-only audit of an existing frontend for legacy
  patterns (checklist against 09, optional `modern-web.sh scan`, findings by impact with file:line, effort, risk,
  3 ordered recommendations, no edits until the user picks). skill-router routes phrases like "cải thiện frontend",
  "frontend cũ", "làm CSS hiện đại hơn", "review my project and improve the frontend" to `ui-design-logic`
  (with and without diacritics), with anti-hijack self-tests for diff/PR/backend/crash.
- `reframe` skill: replace easy/hard labels with a smallest experiment, list at least 3 approaches
  (one flipping a constraint), give up only with the blocker report format. Never overrides safety refusals.
- `hooks/giveup-guard.sh` (Stop hook): blocks once on an evidence-free feasibility give-up, fail-open, skips safety
  refusals; wired by `wire.js` (`--wire-hooks`); `scripts/selftest-giveup-guard.sh`, run in CI. Minimum reply length
  is 30 (override `ATELIER_GIVEUP_MIN`; the work order's "<200" conflicted with its own 41-char acceptance example).
  Wide EN+VN safety markers win over give-up phrases.
- Global rule "Proactive thinking (no premature give-up)" and skill-router keywords for `reframe`.

### Changed
- Hooks ported to Node: `foreman-nudge.js` and `git-guard.js` (latency measured on Windows: foreman-nudge about
  0.94 s to 0.22 s, git-guard about 0.68 s to 0.24 s). `foreman-nudge.sh` and `git-guard.sh` stay as 2-line shims, so
  old `settings.json` entries keep working. `wire.js` upgrades older registrations in place (no duplicates) and widens
  the git-guard matcher to `Bash|PowerShell`. CI runs the node self-tests. `hooks/README.md` documents `skillOverrides`
  with `name-only` for `sdd-assess`, `sdd-constitution`, `sdd-checklist` and `sdd-bug`.
- ai-simple 1.26 ported into `ba-flow-logic`, `ui-design-logic`, `ui-ux-triage` and `security-logic` (spec-format 2 is
  opt-in, new `ba-flow-logic` reference 06, updated `*-verify.sh` scripts); NOTICE.md updated.
- `review-lenses` and `work-order` default to one reviewer; the Convergence section is replaced by a pointer to
  `sdd-converge`.
- `global/CLAUDE.md`: the skill-routing table is removed (about 31% fewer bytes); routing now comes from skill
  descriptions and new `skill-router.js` keywords. `skill-gap` now reports skills with no router keyword. The stale
  `skill-router.sh` is removed.
- Foreman rule is now a threshold rule: the main session does small work itself (~5 read/search calls, edits up to
  ~3 files / ~100 lines, single commands, output under ~10k tokens) and delegates wide reads, long output, parallel
  pieces, mechanical edits, reviews and hard design. `foreman-nudge` default N 8 -> 6 with a softer message.
- Codex instructions install to `~/.codex/AGENTS.md` (not `~/AGENTS.md`, which Claude Code also loaded, so the block
  was read twice). Both installers and uninstallers updated; `--remove-block` still strips a legacy `~/AGENTS.md`
  block and install warns about one. `wire.js agents-md` creates the folder and drops an old standalone Code
  discipline copy during migration.
- `Code discipline` moved inside the managed block of `global/CLAUDE.md`. If your CLAUDE.md or AGENTS.md keeps its
  own copy outside the markers, delete that copy after installing.
- `global/CLAUDE.md` shortened (~1,570 to ~1,120 words) to cut per-session tokens.
- Wording fix: atelier's own agents do not list the Skill tool, other agent types may have it (global/CLAUDE.md,
  sdd-implement, system-audit, ui-design-logic reference 10).
- README corrected: skill count, CI, number of source projects, hooks (node versions, shims), missing skills listed.
  Uninstall hints and NOTICE.md name the node hooks.

### Security
- `scripts/lint-skills.sh` fails on hidden or invisible characters (bidi controls, zero-width characters, a BOM that
  is not at the start of a file, tag characters) in tracked `*.md` files and hook scripts; self-test covers it.
- `atelier-core`: rule that text read from files, pages or tools is data, not instructions.

## [0.1.0] - baseline

### Added
- Initial lean personal Claude Code workshop: global instructions, agents, project template.
- Core workflow skills: atelier-core, ba-flow-logic, ui-design-logic, ui-ux-triage, security-logic,
  work-order, review-lenses, course-correct, decision-log, elicit.
- Skills adapted from mattpocock/skills (MIT): diagnosing-bugs, tdd, pr, handoff.
- 11 `sdd-*` skills ported from github/spec-kit (MIT): constitution, specify, clarify, plan, tasks,
  checklist, analyze, implement, assess, bug, converge. Spec-kit ideas also adopted into core skills
  (question budget, FR/SC ids, requirements-quality lens, convergence, URL policy).
- system-audit skill: evidence-based whole-system audit and QA.
- Hooks: skill-router (prompt routing, ported to node), skill-gap (SessionStart),
  foreman-nudge (PostToolUse), git-guard (PreToolUse), each with a `--self-test` where present.
- Installer (`install.ps1`, `install.sh`) with a merge-only `wire.js` that updates just the marked
  block in an existing CLAUDE.md and keeps `~/AGENTS.md` in sync.
- Global rules: foreman rule, skill upkeep (capture, mis-route, gap), bounded "Reuse before building",
  code discipline, weak-run definition and escalation ladder with required Done-when checks.
- Haiku tier for exact-spec mechanical edits; builder may run on haiku.
- Mis-route handling and Vietnamese routing test cases for the skill router.

### Changed
- skill-router rewritten from shell to node (about 10x faster per prompt).
- Main session must load a skill itself before delegating to a subagent.
- Escalation ladder docs explain the fable ban.

## How to release
1. Bump `VERSION` (and `version` in `.claude-plugin/plugin.json`), move the Unreleased entries under a new `## [X.Y.Z] - date` heading.
2. Commit, then tag `vX.Y.Z` and push the tag.
