# Hooks

The installer copies these into `~/.claude/hooks/`. They only run once registered: pass
`--wire-hooks` (`-WireHooks` on Windows) to the installer, which merges them into
`~/.claude/settings.json` (backup made, safe to repeat). Or wire them yourself as shown below.
`hooks.json` in this folder is for the plugin install only (it registers `skill-router.js`, `pre-tool-guard.js`, `foreman-nudge.js` and `giveup-guard.js` in pure `node` exec form through `${CLAUDE_PLUGIN_ROOT}`; see the README); the installers do not copy it.

## Local router rules (`~/.atelier/router-rules.json`)

Core `hooks/skill-router.js` contains only reusable atelier rules (plus `sdd-converge` and `decision-log` weekly report/planning keywords).
Add personal, external, or optional `extras/sdd/` rules in `~/.atelier/router-rules.json` (override path with `ATELIER_ROUTER_LOCAL`; set `ATELIER_ROUTER_LOCAL=""` to disable):

```json
{
  "rules": [
    { "skill": "week-usage", "pattern": "usage tu[aầ]n|week.?usage", "flags": "i", "priority": "top" }
  ]
}
```

Invalid JSON or invalid regex entries are skipped safely (fail-open). See `extras/sdd/router-rules.json` for a ready-to-copy set.

## pre-tool-guard.js (PreToolUse, Bash and PowerShell)

Single Node dispatcher that runs `git-guard.js` and then `danger-guard.js` in one process, cutting per-command spawn latency roughly in half on Windows. `wire.js` replaces older separate `git-guard` / `danger-guard` registrations with this dispatcher in place. Test: `node hooks/pre-tool-guard.js --self-test`.

## skill-router.js (UserPromptSubmit)

Matches keywords in your prompt (English and Vietnamese) and adds a `[skill-router]` line to the
model's context naming the skills that fit, so e.g. "the UI/UX needs improvement" points at
`ui-design-logic`. It only suggests, never blocks. It is a node script (needs only node, starts in a fraction of a second). Test:
`node hooks/skill-router.js --self-test`. To add a keyword or skill, edit the `RULES` list in the
script (one `['skill', /regex/i],` per line, most specific first; the hint is capped at 3 skills).
Re-running the installer with `--wire-hooks` swaps an older `skill-router.sh` registration for this one, swaps older `sh` registrations of foreman-nudge and git-guard for the node ones, and widens an older `Bash`-only git-guard matcher to `Bash|PowerShell` (in place, no duplicate entries).

## foreman-nudge.js (PostToolUse)

Counts the main session's own tool calls (subagent calls, recognised by `agent_id`, are ignored).
After 6 in a row (the rule allows ~5 small calls) with no subagent call it adds a `[foreman]` reminder: delegate the next chunk.
A subagent call resets the count. Change the threshold with `ATELIER_FOREMAN_N`. It runs after
every tool call, so it adds a small delay per call (node: about 0.2 s on Windows; the old sh version took about 0.9 s). It is a node script; `foreman-nudge.sh` is only a 2-line shim that runs it, so a settings.json that still says `sh ~/.claude/hooks/foreman-nudge.sh` keeps working. Test: `node hooks/foreman-nudge.js --self-test`.

## giveup-guard.js (Stop)

Pure Node port of `giveup-guard.sh` (`giveup-guard.sh` stays as a 2-line shim for legacy `settings.json` entries). Catches a final answer that gives up on a feasibility problem ("cannot be done", "too complex",
"không làm được", "quá phức tạp" ...) with no evidence, and blocks it once so the model tries other
approaches (skill `reframe`) before saying no. It blocks only when all three hold: a high-confidence
give-up phrase matches, the text has no evidence (code fence, "tried"/"đã thử" list, error quote,
`file:line`, "blocker"/"chặn ở"), and no safety marker (policy, unsafe, harmful, not allowed,
permission, malware, illegal, dangerous, "unable to help/assist", an toàn, bất hợp pháp, không thể giúp, chính sách, quyền and more; safety markers always win). Safety refusals are never touched.
Design: one retry only (`stop_hook_active` true or "true" => allow), replies under 30 characters are skipped
(change with `ATELIER_GIVEUP_MIN`), and it fails open: bad input or a transcript it cannot read all mean exit 0 with no output.
It reads `last_assistant_message`, else the text of the LAST assistant entry in `transcript_path` (no text there => allow).
Needs node only. Wired as a `Stop` hook by `--wire-hooks`.
Test: `node hooks/giveup-guard.js --self-test` or `bash scripts/selftest-giveup-guard.sh`.

## skill-gap.js (SessionStart)

Pure Node port of `skill-gap.sh` (`skill-gap.sh` stays as a 2-line shim). Lists skills installed in `~/.claude/skills`
that have no keyword in `skill-router.js` or `~/.atelier/router-rules.json`, so a skill you just added gets wired in.
Silent when nothing is missing. Test: `node hooks/skill-gap.js --self-test`.

## git-guard.js (PreToolUse, Bash and PowerShell)

This hook blocks the commands that destroy uncommitted user work: `git reset`, `git stash`,
`git restore`, and `git checkout -- <path>`. It still allows `git checkout -b`,
`git log --grep reset`, and similar commands. The source is ai-simple
(`templates/pretooluse-git-guard.sh`), ported to node for speed (about 0.2 s per call on Windows instead of about 0.6 s). The hook matches command strings, so it stops
accidents. It will not stop a deliberate workaround such as an alias or a wrapper script.
`git-guard.sh` is only a 2-line shim that runs the node script, so an old `sh ~/.claude/hooks/git-guard.sh` registration stays protected until you re-run the installer with `--wire-hooks`.

Requirements: node (already required by the installer).

1. Copy the file to `~/.claude/hooks/git-guard.js` (all projects) or to
   `<repo>/.claude/git-guard.js` (one project).
2. Add this to `~/.claude/settings.json` or `<repo>/.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash|PowerShell",
        "hooks": [ { "type": "command", "command": "node ~/.claude/hooks/git-guard.js" } ] }
    ]
  }
}
```

3. Optional self-test: `node ~/.claude/hooks/git-guard.js --self-test`.

Exit code 2 denies the call and shows the reason to the agent. Input it cannot parse is allowed
through (fail-open). Compared with the old sh version it also catches a git call on a later line of a multi-line command, `git reset;` with a trailing semicolon and a tab between `git` and the subcommand (it never allows anything the old one denied).

## danger-guard.js (PreToolUse, Bash and PowerShell)

A security tightening next to git-guard. It blocks only clearly catastrophic filesystem and disk commands, so it can stay on all the time:

- recursive delete (`rm -r/-rf/-fr`, `Remove-Item -Recurse`, `rd /s`, `rmdir /s`, `del /s`) whose target is a drive root (`C:\`), `/`, a home directory
  (`~`, `$HOME`, `%USERPROFILE%`, `C:\Users\<name>`, `/home/<name>`) or a system folder (`C:\Windows`, `/etc`, `/usr`, ...), also as a bare wildcard (`/*`, `C:\*`, `~/*`);
- `mkfs` on a block device, `format C:`, `dd of=/dev/sd*` (also nvme, vd, disk), `diskpart` with `clean`, `Clear-Disk`, `Format-Volume`;
- the fork-bomb literal and `chmod -R 777 /`.

Deleting a normal project folder (`rm -rf node_modules`, `Remove-Item -Recurse -Force .\build`, `rm -rf ./dist`, `$env:TEMP\x`) stays allowed. Piping a download into a shell (`curl | sh`, `iwr | iex`), `find / -delete` and `chown -R` are out of scope.

Quoted text counts as data: only the command word of each segment is judged, so `echo "rm -rf /"` and `git commit -m "never rm -rf /"` pass (same idea as git-guard). `sudo`, `env`, `xargs` and similar wrappers are skipped, and the string given to `bash -c`, `cmd /c`, `powershell -Command` or `eval` is scanned too. The one exception is the fork bomb: it is a literal and is denied wherever it appears. Like git-guard it stops accidents, not deliberate workarounds (variables, aliases, helper scripts, `-EncodedCommand`).

On a deny it exits 2 with a message that starts `atelier danger-guard DENY (rule:...)` and tells the agent to ask you to run the command yourself. Input it cannot parse is allowed through (fail-open).

Install: `--wire-hooks` registers it (idempotent, no duplicate, re-runs are safe). By hand: copy `danger-guard.js` to `~/.claude/hooks/` and add a second `PreToolUse` group with matcher `Bash|PowerShell` and command `node ~/.claude/hooks/danger-guard.js` (same shape as the git-guard entry above). Test: `node hooks/danger-guard.js --self-test`.

## Quieter skill list (skillOverrides, user setting)

Every model-invocable skill puts its name and description into the context on every turn. The
`skillOverrides` setting (any settings file; documented at code.claude.com/docs/en/skills, section
"Override skill visibility from settings", and code.claude.com/docs/en/settings-reference) maps a skill
name to `"on"` (default), `"name-only"` (Claude sees the name, no description; `/name` still works),
`"user-invocable-only"` (hidden from Claude, you can type `/name`) or `"off"` (hidden everywhere).
It does not affect plugin skills. Rarely used skills can be collapsed without editing their SKILL.md:

```json
{ "skillOverrides": { "sdd-assess": "name-only", "sdd-constitution": "name-only",
                     "sdd-checklist": "name-only", "sdd-bug": "name-only" } }
```

Routing still works for them (the CLAUDE.md table row and the skill-router keyword stay). To undo:
delete the keys, or set a value to `"on"`, in `~/.claude/settings.json`; or press Space on the skill
in the `/skills` menu. `/skill-doctor` (Claude Code v2.1.252+) shows each skill's cost and use.

## Skill linters (pre-commit, per project)

`ba-verify.sh`, `design-verify.sh`, `security-verify.sh` and `triage-verify.sh` ship inside
their skills. They are read-only POSIX linters for the spec docs in `docs/app-map/`. To enforce
them in a project, call them from that project's `.git/hooks/pre-commit` (or `.githooks/`):

```sh
#!/bin/sh
S="$HOME/.claude/skills"
sh "$S/ba-flow-logic/ba-verify.sh" --staged || exit 1
sh "$S/ui-design-logic/design-verify.sh" --staged || exit 1
sh "$S/security-logic/security-verify.sh" --staged || exit 1
```
