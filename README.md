# atelier

A lean, personal Claude Code setup for one developer.

In a workshop the master sets the direction and the apprentices do the work, each one matched
to a job that fits their skill. Atelier applies the same idea to Claude Code:

- **You are the master.** You decide what to build and approve anything irreversible.
- **The main session is the foreman.** It classifies requests, routes context, does the work itself
  by default, triages results and reports back.
- **Subagents are the apprentices.** They are called in when they help: parallel pieces, long output,
  or a review with fresh eyes. Each gets a self-contained brief and runs at the cheapest model and
  effort that can do the job well.

Atelier draws on four upstream projects (see NOTICE.md): ai-simple, BMAD-METHOD, mattpocock/skills and github/spec-kit. From **ai-simple** it takes risk tiers, minimal context
routing, the ba-spec acceptance criteria used as the behaviour oracle, doc/code drift
awareness, the BA → design → build → triage pipeline and the cross-cutting security review.
From **BMAD-METHOD** it takes ideas only: review lenses, a per-task decision log, build
routes, the spec as a handoff contract, course correction and elicitation. Everything is
plain Markdown plus two small installers. There is no Node CLI. GitHub Actions CI lints the skills, runs the hook and script self-tests and an install/uninstall round trip on Ubuntu and Windows.

## Workflow

```
                         you (master): intent, approvals
                                   │
                                   ▼
  ┌──────────────── main session (foreman) · skill: atelier-core ────────────────┐
  │ LOGIC or REQUEST? → read only what it needs → risk tier GREEN/YELLOW/RED      │
  └───────────────────────────────────────────────────────────────────────────────┘
          │ vague need                │ needs UI                   │ clear change
          ▼                           ▼                            │
   ba-flow-logic ──ba-spec──►  ui-design-logic ──design-spec──┐    │
   (AC = behaviour oracle)     (architect, opus)              │    │
                                                              ▼    ▼
                                    work-order  (kernel + route + review depth)
                                       │ oneshot (≤~100 lines) │ full (written work order)
                                       ▼                       ▼
                                    main session or builder ── code + tests + docs
                                       │
                                       ▼
                     review-lenses: none | quick | thorough (reviewer, sonnet/opus)
                                       │ triage: patch → builder · plan flaw → amend
                                       │         intent gap → ask you · defer → list
                                       ▼
                                     done ──► app misbehaves later? ui-ux-triage
                                                (reads both oracles, only RED reaches you)

  Cross-cutting:  security-logic (any stage) · decision-log (append-only, every
                  non-trivial task) · course-correct (plan broke) · elicit (pressure-test)
  Reverse handoffs: triage, design or security find the spec wrong → back to ba-flow-logic
```

**Risk tiers** (from ai-simple principle 06):

- **GREEN.** Git can undo it. Proceed without asking.
- **YELLOW.** Undo needs a prepared step, such as a down migration or a flag. Do the safe
  version and list it under `## Assumptions`.
- **RED.** Irreversible, or it breaks production. Stop and ask exactly **one** combined
  question with a recommended option. Keep doing the non-RED parts of the task meanwhile.

**Authority is a separate axis.** Something can be easy to undo and still need your explicit
OK: installs, external messages, publish/deploy, push, or reading production data.

## Skills

| Skill | Origin | Who runs it (model, effort) |
|---|---|---|
| `atelier-core` | ai-simple `ai-simple-product-dev`, slimmed, plus new English sections | Main session (inline) |
| `ba-flow-logic` | ai-simple upstream + your local trigger/handoff wording | Main session leads; `architect` (opus, high) for flow optimization; `explorer` (haiku, low) for lookup |
| `ui-design-logic` | ai-simple upstream + your local trigger wording | `architect` (opus, high) for the spec; `builder` (sonnet, low–medium) builds; `reviewer` (sonnet, medium) for screenshot QA |
| `ui-ux-triage` | ai-simple upstream + your local description | Main session as Lead; Fixer `builder` (sonnet, medium); Advisor `architect` (opus, high) |
| `security-logic` | ai-simple upstream | `reviewer`: opus/high on auth, payment, crypto or migrations; sonnet/medium otherwise |
| `system-audit` | atelier | Main session leads; evidence-based audit + QA of a whole running system, one scored report, fixes only safe items |
| `work-order` | new, inspired by BMAD-METHOD | Main session writes it (`architect` for complex work); `builder` executes |
| `review-lenses` | new, inspired by BMAD-METHOD | One `reviewer` per lens: sonnet/medium for quick, opus/high for thorough |
| `decision-log` | new, inspired by BMAD-METHOD | Whoever does the work (no subagent) |
| `course-correct` | new, inspired by BMAD-METHOD | `architect` (opus, high); main session asks you |
| `elicit` | new, inspired by BMAD-METHOD | Main session inline; `architect` (opus, high) for heavy methods |
| `diagnosing-bugs`, `tdd`, `pr`, `handoff` | adapted from mattpocock/skills (MIT), see NOTICE.md | Main session (inline) |
| `reframe` | atelier | Main session inline; stops premature "can't do it" answers, paired with the `giveup-guard` Stop hook |
| Spec-first lane (optional `extras/sdd/`: `sdd-specify`, `sdd-clarify`, `sdd-plan`, `sdd-checklist`, `sdd-tasks`, `sdd-analyze`, `sdd-implement`, `sdd-constitution`, `sdd-bug`, `sdd-assess`; `sdd-converge` stays in `skills/`) | adapted from github/spec-kit (MIT), see NOTICE.md | Opt-in via `--with-sdd` / `-WithSdd`; see [extras/sdd/README.md](extras/sdd/README.md) |

Each SKILL.md states its delegation in its body. Atelier deliberately does **not** set `model:`
in skill frontmatter. That field switches the model of the main session while the skill is
active, but atelier's model choice belongs to the subagent that runs the work.

Naming: the four ai-simple skills keep their upstream names, so installing atelier replaces
your older local copies in place (after a backup) instead of creating duplicates. New skills
use short, plain kebab-case names that say what the skill does.

## Agents

All five live in `agents/` and use the standard Claude Code subagent frontmatter: `name`,
`description`, `tools`, `model` and `effort`.

| Agent | Model | Effort | Tools | Job |
|---|---|---|---|---|
| `router` | haiku | low | Read, Glob, Grep | Lists the context `.md` files to read and scores the risk tier (ai-simple `context-router`) |
| `explorer` | haiku | low | Read, Glob, Grep | Read-only lookup with `path:line` evidence |
| `builder` | sonnet | medium | Read, Edit, Write, Glob, Grep, Bash | Implements a work order. Stops at RED; no commits unless the brief grants them |
| `reviewer` | sonnet | medium | Read, Glob, Grep, Bash (read-only) | Runs exactly one lens and returns findings only |
| `architect` | opus | high | Read, Glob, Grep, Write, Edit, Bash (read-only) | Work orders, design-specs, ADRs, course corrections. Writes no production code |

The foreman may override the model or effort for a single call. Typical overrides:
`builder` at low when a check can fail the result (raise it only if the check fails) or high for
multi-module work without one, and `reviewer` at
opus/high for thorough or security reviews.

## Layout

```
atelier/
├── README.md · NOTICE.md · LICENSE · .gitignore · .gitattributes
├── install.ps1 · install.sh        install into ~/.claude (hash manifest, timestamped backups)
├── uninstall.ps1 · uninstall.sh    remove what the installer recorded, keep files you edited
├── .claude-plugin/                 plugin.json + marketplace.json (optional plugin install, see below)
├── global/CLAUDE.md                atelier block (risk tiers, delegation, tests and reports, code, corrections and skill upkeep), merged into CLAUDE.md
├── skills/<name>/SKILL.md          17 core skills (+ references/, templates/, opt-in *-verify.sh)
├── extras/sdd/<name>/SKILL.md      10 optional sdd-* skills (opt-in --with-sdd / -WithSdd)
├── personal/<name>/SKILL.md        your own project skills: git-ignored, installed unless --no-personal
├── agents/*.md                     router, explorer, builder, reviewer, architect
├── adapters/README.md              light multi-agent notes (Claude Code canonical; Codex & Antigravity)
├── hooks/                          pure Node hooks: pre-tool-guard (git-guard + danger-guard), giveup-guard, shell-parse, wire.js, .sh shims + hooks.json (plugin)
├── scripts/                        verify-all.js, measure-footprint.js, eval-skills.js, analyze-agents.js, lint-skills.sh, check-links.js, check-hidden-chars.js, selftests
├── evals/                          test cases for eval-skills.js: small projects with known bugs
└── project-template/               drop into a new repo: CLAUDE.md (tiny) + .claude/settings.json + scripts/check.cjs + docs/
    └── docs/ app-map/ · work-orders/ · decision-log/ · decisions/
```

Why this layout differs a little from the original plan:

- `personal/` keeps project-specific skills apart from the reusable ones. Git ignores its content, so
  they stay on your machine. The installer still installs them, and you can skip them with
  `--no-personal` / `-NoPersonal`. See [personal/README.md](personal/README.md).
- `hooks/` is a separate folder, so nothing in it can be mistaken for something the installer
  wires up.
- `project-template/docs/app-map/` exists because the ai-simple skills and their linters look
  for `ba-spec`, `design-spec` and `security-review` files there.

## Install

```powershell
# Windows PowerShell
.\install.ps1 -DryRun          # preview
.\install.ps1                  # install
.\install.ps1 -NoPersonal -NoClaudeMd
.\install.ps1 -WithSdd -SyncAgents   # optional sdd-* pack + mirror active skills to ~\.agents\skills
```

```bash
# macOS / Linux / Git Bash
./install.sh --dry-run
./install.sh
./install.sh --no-personal --no-claude-md --claude-home /path/to/.claude
./install.sh --with-sdd --sync-agents   # optional sdd-* pack + mirror active skills to ~/.agents/skills
```

The installer copies `skills/*` and `personal/*` to `~/.claude/skills/<name>/`, `agents/*.md`
to `~/.claude/agents/` and `hooks/*` to `~/.claude/hooks/`. `global/CLAUDE.md` is merged, not
copied: only the block between the `atelier:begin/end` markers is replaced, the rest of your
`CLAUDE.md` stays. The same block is merged into `~/.codex/AGENTS.md` (Codex copy, never `~/AGENTS.md`, which Claude Code would load a second time; created if missing,
one-time migration if it has no markers; a block left in a legacy `~/AGENTS.md` is reported, and `--remove-block` strips it), skipped with `--no-claude-md` / `-NoClaudeMd`. Before it replaces anything, it copies the old version to
`~/.claude/atelier-backups/<yyyyMMdd-HHmmss>/`. It edits
`settings.json` only with `--wire-hooks` / `-WireHooks`, which registers pre-tool-guard
and giveup-guard (needs node). Every run also removes the entries of hooks atelier no
longer ships, after a backup, because their files are deleted. Restart Claude Code
afterwards so it picks up the new agents.

Upgrade and uninstall are hash-safe. Every installed file is recorded with its SHA-256 in
`~/.claude/.atelier-manifest` (`install.ps1` and `install.sh` write the same format and can
replace each other). Re-running the installer replaces only files you have not touched. A file
you edited is kept, the new version is written next to it as `<file>.atelier-new` with a WARN,
and `--force` / `-Force` overwrites it after a backup. Files removed from the repo are deleted
the same way. So edit the repo copy, not the installed one. `./uninstall.sh` or
`.\uninstall.ps1` (`--dry-run` / `-DryRun` first) removes only files still identical to the
manifest, keeps your edited ones, and deletes empty folders. It leaves the `CLAUDE.md` /
`.codex/AGENTS.md` block and the `settings.json` hooks alone unless you add `--remove-block` /
`-RemoveBlock` (block only). With no manifest it refuses.

To start a project, copy `project-template/` into the repo root (`cp -r project-template/. <repo>/`, so the
hidden `.claude/` folder comes along; merge `settings.json` by hand if the repo has one), fill the `{{...}}` blanks in
`CLAUDE.md`, and delete the doc folders you don't need.

### Install as a Claude Code plugin (optional)

The repo is also a Claude Code plugin (`.claude-plugin/plugin.json`, marketplace in
`.claude-plugin/marketplace.json`, hooks in `hooks/hooks.json`; layout per
code.claude.com/docs/en/plugins-reference). It adds the skills and agents, and registers the
hooks through `${CLAUDE_PLUGIN_ROOT}`, without touching `~/.claude` files:

```
/plugin install atelier --marketplace ggakasr/atelier
```

or, from a local clone: `claude plugin marketplace add <path to this repo>` then
`claude plugin install atelier@atelier-marketplace`. Remove it with `claude plugin uninstall atelier`
(no leftover hooks or files in `~/.claude`). Run `claude plugin validate .` after editing the manifests.

Use the plugin when you want a clean add/remove and plugin-managed updates. Use `install.sh` /
`install.ps1` when you want the `CLAUDE.md` / Codex `AGENTS.md` block, your `personal/` skills, or
hooks wired into `settings.json`. What the plugin does not do:

- It does not load `global/CLAUDE.md` (a plugin cannot add a `CLAUDE.md` to context), so the risk tiers, delegation, test and report rules are absent. Merge that block yourself, or keep using the installer for it.
- It has no `personal/` skills.
- Plugin components are namespaced: `/atelier:work-order`, agent `atelier:builder`. The skill and agent text says `builder`, `reviewer` and so on; use the namespaced agent name when you spawn one.
- Keep `version` in `plugin.json` equal to `VERSION`; installed plugin copies update only when it changes.

**Do not use both on the same `~/.claude`.** A live installer copy plus the plugin loads every
skill twice (`work-order` and `atelier:work-order`), doubles the descriptions in context, and
fires every hook twice. To switch, first run `uninstall.sh` / `uninstall.ps1` (without
`--remove-block`, so the `CLAUDE.md` block stays, since the plugin cannot supply it), delete the
atelier hook entries from `settings.json`, then install the plugin.

## Hooks and extras

- `hooks/giveup-guard.js`: pure Node Stop guard against evidence-free give-ups. Legacy `.sh`
  files are 2-line shims. See `hooks/README.md`.
- `hooks/pre-tool-guard.js`: single PreToolUse dispatcher (Bash and PowerShell) running `git-guard.js` (blocks
  git commands that discard uncommitted work or force a push, and allows their harmless forms) and `danger-guard.js` (blocks clearly catastrophic
  filesystem/disk commands) in one Node process.
- `scripts/verify-all.js`: cross-platform runner checking `VERSION` vs `plugin.json`, `hooks.json`, JS syntax, all
  hook self-tests, `check-links.js` (dead references), `measure-footprint.js --check`, and bash lint/selftests when bash is available. The footprint check also caps each `SKILL.md` at about 5,000 tokens,
  the part Claude Code keeps after a compaction.
- `project-template/.claude/settings.json` stops Claude's file tools from reading `.env` files (`.env.example` stays
  readable) and asks before `git push`. A script that opens the file itself can still read it, so this is a guardrail
  and not a vault. `project-template/scripts/check.cjs` runs the project's typecheck, lint, test and build in one command.
- `scripts/eval-skills.js`: runs a task with a skill and without it and compares score and cost, so you can see which
  skills are worth keeping. It is free until you add `--run`, which uses your own Claude usage. See [evals/](evals/README.md).
- `scripts/analyze-agents.js`: read-only local scan of `~/.claude/projects` to diagnose `general-purpose` vs custom agent usage.
- `skills/ui-design-logic/ui-fingerprint.js`: counts the usual signs of AI-made UI (gradients, default purple, glass, emoji,
  stray colours) in a folder, to compare before and after a redesign. It mostly reads Tailwind classes and never blocks.
- `*-verify.sh` inside four of the skills: read-only POSIX linters for spec docs, which you
  can wire into a project's pre-commit hook. On Windows they run under Git Bash.

## Not included (and why)

- **ai-simple's Node CLI, CI workflows, the 1000-line pre-commit hook, `/fl` `/audit` `/learn`
  commands, its evals, and principles 09, 10 and 13.** They are heavy, need the CLI, or target
  teams. Claude Code's skills and worktrees cover the solo case.
- **BMAD's runtime, Python scripts, ticket tree, persona menus, party mode, toolsmith and
  i18n.** Atelier keeps only the ideas listed above, rewritten.
- **ai-simple's `ui-design-logic/research/` calibration notes and Codex agent files.**
  Nothing in the skills references them.

## Credits

- **ai-simple** © 2026 Long (Long-Forfun), MIT. Most of the Vietnamese skill text and the
  methodology come from it, along with the ideas it credits to Ponytail, Hallmark and Impeccable.
- **BMAD-METHOD** © 2025 BMad Code, LLC, MIT. The five new skills are inspired by it. BMad™
  and BMAD-METHOD™ are trademarks of BMad Code, LLC, and atelier is not affiliated with it.

Full notices are in [NOTICE.md](NOTICE.md). Atelier itself is © 2026 ggakasr, MIT, see [LICENSE](LICENSE).
