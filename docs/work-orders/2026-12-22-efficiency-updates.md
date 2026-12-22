---
title: Efficiency updates (12 changes from the 0.2.0 evaluation)
slug: efficiency-updates
status: done
route: full
review: quick
risk_tier: GREEN
baseline_revision: 8ea75f9
decision_log: none
specs: []
---

# Efficiency updates

## Intent (frozen after approval)

> Ok great. Follow your suggestions and make the updates for me.

Interpretation: make the 12 ranked changes from the 2026-12-22 evaluation of atelier 0.2.0 on a branch, one commit per change, and leave `main` alone until the user merges.

## Why

The evaluation found that atelier's size is fine (about 4,700 tokens per session), but one global rule and three hooks steer Claude into extra subagents, wrong skills and repeated answers. Four skills are also longer than the 5,000 tokens that Claude Code keeps of a skill after compaction, so their exit checks get cut.

## Capabilities

- **C-1** Project-specific skills stay out of the public repo; `personal/` is a local, git-ignored folder the installers still read.
- **C-2** No delegation quota: the main session works directly by default, and `foreman-nudge` is gone.
- **C-3** No keyword router: `skill-router`, `skill-gap` and `eval-router` are gone, and re-running the installer cleans their entries out of `settings.json`.
- **C-4** `giveup-guard` no longer blocks a finished reply that mentions scope or says something is impossible.
- **C-5** `global/CLAUDE.md` is a shorter set of rules.
- **C-6** `git-guard` allows the harmless forms of stash, restore and reset, and denies the destructive forms it used to miss.
- **C-7** `ui-ux-triage`, `ui-design-logic`, `ba-flow-logic` and `security-logic` each fit in 5,000 tokens, with their rules moved to `references/`, not dropped.
- **C-8** A runnable with-and-without test for skills.
- **C-9** `project-template/` ships `.claude/settings.json` and one check script.
- **C-10** A correction leads to "fix every copy, then propose a rule".
- **C-11** Builders start on low effort when a check exists.
- **C-12** The methodology files no longer point to commands, templates and principles that atelier does not ship.

## Non-goals

- Deleting any skill: that waits for real results from C-8.
- Rewriting git history.
- Changing the user's live `~/.claude`.
- The report's "smaller points" and borrowed skills that are not in the 12 items.

## Done when

- [x] `node scripts/verify-all.js` exits 0 — verified by: `verify-all: ALL PASS` on the finished branch (Linux)
- [x] Linux install, upgrade from 0.2.0 and uninstall work against a throwaway home — verified by: the CI round trip (145 files, `round trip OK`); an upgrade of a 0.2.0 install with hooks wired: retired entries gone, own hooks, settings and edited files kept, `git reset --hard` denied and `git status` allowed through the installed hook
- [x] No tracked file outside history (CHANGELOG, work orders) names a removed file — verified by: `git grep`; the only mentions left are the installers', wire.js's and the hooks README's cleanup of old installs
- [x] The four heavy skills are each at most 5,000 tokens — verified by: Claude Code's own `/context` count: ui-ux-triage 4.8k, ui-design-logic 4.6k, ba-flow-logic 4.9k, security-logic 4.6k (atelier-core 4.9k)

## Change log

- 2026-12-22: Created after the user approved the evaluation's suggestions.
- 2026-12-22: All 12 done. A fresh-eyes review found 12 more points (most important: an apostrophe in a comment hid the next command from git-guard); all fixed with regression cases.
- Not verified: the PowerShell installers were read but not run (the CI job on Windows runs them), and `eval-skills.js --run` was tried only with a stand-in for Claude, so there are no real results yet.
