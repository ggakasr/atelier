# Hooks

The installer copies these into `~/.claude/hooks/`. They only run once registered: pass
`--wire-hooks` (`-WireHooks` on Windows) to the installer, which merges them into
`~/.claude/settings.json` (backup made, safe to repeat). Or wire them yourself as shown below.
`hooks.json` in this folder is for the plugin install only (it registers `pre-tool-guard.js` and `giveup-guard.js` in pure `node` exec form through `${CLAUDE_PLUGIN_ROOT}`; see the README); the installers do not copy it.

Atelier no longer ships `foreman-nudge` (it pushed work into subagents after a fixed number of calls), nor
`skill-router` and `skill-gap` (a keyword list that suggested skills; Claude Code already shows Claude every installed
skill with its description). A `~/.atelier/router-rules.json` you made for the router is no longer read. Every installer
run removes leftover entries of retired hooks from `~/.claude/settings.json` (backup first), because their files are
deleted and the entry would fail on every event. If you had edited one of those files, the file and its entry stay. Entries in a project's `.claude/settings.json` are yours to delete.

## pre-tool-guard.js (PreToolUse, Bash and PowerShell)

Single Node dispatcher that runs `git-guard.js` and then `danger-guard.js` in one process, cutting per-command spawn latency roughly in half on Windows. `wire.js` replaces older separate `git-guard` / `danger-guard` registrations with this dispatcher in place. If one of the guards crashes, the other still runs and you see the error. Both guards read commands with `shell-parse.js`. Test: `node hooks/pre-tool-guard.js --self-test`.

## giveup-guard.js (Stop)

Pure Node port of `giveup-guard.sh` (`giveup-guard.sh` stays as a 2-line shim for legacy `settings.json` entries). Catches a final answer that gives up on a feasibility problem ("cannot be done", "too complex",
"không làm được", "quá phức tạp" ...) with no evidence, and blocks it once so the model tries other
approaches (skill `reframe`) before saying no. It blocks only when all four hold: a high-confidence
give-up phrase matches ("too complex" / "quá phức tạp" count only with a sign of stopping; "out of scope", "impossible", "not possible" and their Vietnamese forms do not count, since
finished replies use them), nothing shows that work was finished ("Done", "tests pass", "đã sửa") or offers a way forward ("I recommend", "nên tách"), the text has no evidence (code fence, "tried"/"đã thử" list, error quote,
`file:line`, "blocker"/"chặn ở"), and no safety marker (policy, unsafe, harmful, not allowed,
permission, malware, illegal, dangerous, "unable to help/assist", an toàn, bất hợp pháp, không thể giúp, chính sách, quyền and more; safety markers always win). Safety refusals are never touched.
Design: one retry only (`stop_hook_active` true or "true" => allow), replies under 30 characters are skipped
(change with `ATELIER_GIVEUP_MIN`), and it fails open: bad input or a transcript it cannot read all mean exit 0 with no output.
It reads `last_assistant_message`, else the text of the LAST assistant entry in `transcript_path` (no text there => allow).
Needs node only. Wired as a `Stop` hook by `--wire-hooks`.
Test: `node hooks/giveup-guard.js --self-test` or `bash scripts/selftest-giveup-guard.sh`.

## git-guard.js (PreToolUse, Bash and PowerShell)

This hook blocks the git commands that throw away the user's uncommitted work or someone else's commits, and lets
their harmless forms through:

| Command | Denied | Allowed |
|---|---|---|
| `reset` | any mode, a commit, or no path | `reset HEAD <path>`, `reset -- <path>` (only unstages) |
| `stash` | bare, push, pop, apply, drop, clear, branch | `list`, `show`, `create` |
| `restore` | `<path>`, or `--staged` with `--worktree` | `--staged <path>` (only unstages) |
| `checkout` | `-- <path>`, `.`, `-f`, `-p`, `<commit> <path>`, an existing file or folder | a branch, `-b <branch>` |
| `switch` | `-f`, `--discard-changes` | a branch, `-c <branch>` |
| `clean` | everything but a dry run | `-n`, `--dry-run` |
| `worktree` | `remove --force` | add, list, prune, `remove` |
| `push` | `--force`, `-f`, `--mirror`, `+<ref>` | a normal push, `--force-with-lease` |
| recursive delete | a `.git` folder | anything else (see danger-guard below) |

Quoted text is data (`git commit -m "git reset"` passes), but a string given to `bash -c`, `cmd /c`, `powershell -Command`
or `eval` is scanned. Comments and heredoc text are skipped. The hook matches command strings, so it stops accidents. It will not stop a deliberate workaround
such as an alias or a wrapper script. It started as ai-simple's `templates/pretooluse-git-guard.sh`.
`git-guard.sh` is only a 2-line shim that runs the node script, so an old `sh ~/.claude/hooks/git-guard.sh` registration stays protected until you re-run the installer with `--wire-hooks`.

Requirements: node (already required by the installer).

1. Copy `git-guard.js` and `shell-parse.js` (the command parser) to `~/.claude/hooks/`
   (all projects) or to `<repo>/.claude/` (one project).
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
through (fail-open).

## danger-guard.js (PreToolUse, Bash and PowerShell)

A security tightening next to git-guard. It blocks only clearly catastrophic filesystem and disk commands, so it can stay on all the time:

- recursive delete (`rm -r/-rf/-fr`, `Remove-Item -Recurse`, `rd /s`, `rmdir /s`, `del /s`) whose target is a drive root (`C:\`), `/`, a home directory
  (`~`, `$HOME`, `%USERPROFILE%`, `C:\Users\<name>`, `/home/<name>`) or a system folder (`C:\Windows`, `/etc`, `/usr`, ...), also as a bare wildcard (`/*`, `C:\*`, `~/*`);
- `mkfs` on a block device, `format C:`, `dd of=/dev/sd*` (also nvme, vd, disk), `diskpart` with `clean`, `Clear-Disk`, `Format-Volume`;
- the fork-bomb literal and `chmod -R 777 /`.

Deleting a normal project folder (`rm -rf node_modules`, `Remove-Item -Recurse -Force .\build`, `rm -rf ./dist`, `$env:TEMP\x`) stays allowed. Piping a download into a shell (`curl | sh`, `iwr | iex`), `find / -delete` and `chown -R` are out of scope.

Quoted text counts as data: only the command word of each segment is judged, so `echo "rm -rf /"` and `git commit -m "never rm -rf /"` pass (same idea as git-guard). `sudo`, `env`, `xargs` and similar wrappers are skipped, and the string given to `bash -c`, `cmd /c`, `powershell -Command` or `eval` is scanned too. The one exception is the fork bomb: it is a literal and is denied wherever it appears. Like git-guard it stops accidents, not deliberate workarounds (variables, aliases, helper scripts, `-EncodedCommand`).

On a deny it exits 2 with a message that starts `atelier danger-guard DENY (rule:...)` and tells the agent to ask you to run the command yourself. Input it cannot parse is allowed through (fail-open).

Install: `--wire-hooks` registers it (idempotent, no duplicate, re-runs are safe). By hand: copy `danger-guard.js` and `shell-parse.js` to `~/.claude/hooks/` and add a second `PreToolUse` group with matcher `Bash|PowerShell` and command `node ~/.claude/hooks/danger-guard.js` (same shape as the git-guard entry above). Test: `node hooks/danger-guard.js --self-test`.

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

Claude then sees only the name, so it picks them less often; ask for them by name. To undo:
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
