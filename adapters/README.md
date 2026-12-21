# Multi-Agent Adapters

Claude Code is the canonical runtime for `atelier` (`skills/`, `agents/`, `global/CLAUDE.md`, `hooks/`).
Codex and Antigravity are supported lightly from this single source of truth — without duplicating or compiling `SKILL.md` bodies.

## Where each tool reads instructions & skills

| Tool | Instructions | Skills | Hooks / Subagents |
|---|---|---|---|
| **Claude Code** (primary) | `~/.claude/CLAUDE.md` (managed block) | `~/.claude/skills/` | `~/.claude/hooks/` (Node) + `~/.claude/agents/` |
| **Codex** (optional) | `~/.codex/AGENTS.md` (managed block, synced by installer) | `~/.agents/skills/` (opt-in `--sync-agents`) | Not wired; follow rules inline |
| **Antigravity** (optional) | Workspace rules / system prompt | `~/.agents/skills/` (opt-in `--sync-agents`) | Uses its own subagent/browser tools |

## Syncing skills to `~/.agents/skills/`

Pass `-SyncAgents` (PowerShell) or `--sync-agents` (Bash) to the installer:

```powershell
.\install.ps1 -SyncAgents
.\install.ps1 -SyncAgents -WithSdd -AgentsHome D:\tmp\agents-skills   # isolated test
```

```bash
./install.sh --sync-agents
./install.sh --sync-agents --with-sdd --agents-home /tmp/agents-skills
```

Safety rules for the mirror:
- Uses its own SHA-256 manifest at `<agents-home>/.atelier-manifest`.
- If a file already exists with different content (either edited after a previous sync or pre-existing without a manifest, such as a Codex-adapted `atelier-core`), it is **kept**, the repo copy is written beside it as `<file>.atelier-new`, and a `WARN` line is printed. Pass `-Force` / `--force` only if you want to back up and overwrite it.
- Other skills you installed in `~/.agents/skills/` are never touched.

## Concept mapping when running outside Claude Code

| Atelier (Claude Code) | Codex / Antigravity equivalent |
|---|---|
| `router` / `explorer` (`haiku`, `low`) | Lightweight/fast read-only lookup subagent or inline search |
| `builder` (`sonnet`, `medium`) | Main editor or coding subagent |
| `reviewer` (`sonnet`/`opus`) | Fresh-context review subagent or second pass |
| `architect` (`opus`, `high`) | High-reasoning planning pass |
| `Skill` tool | Read the referenced `SKILL.md` path directly |
| `Bash` / `PowerShell` hooks | Run `node scripts/verify-all.js` or obey risk tiers / `git-guard` rules manually |
