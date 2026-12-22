# Personal skills (local only)

Put a project-specific skill here as `personal/<name>/SKILL.md` and the installers copy it to
`~/.claude/skills/<name>/` with the rest. Skip the folder with `--no-personal` / `-NoPersonal`.

Everything in this folder except this file is git-ignored, because the atelier repo is public and
such skills tend to describe private projects.

A skill that is installed but no longer found here counts as removed: the next install backs it up to
`~/.claude/atelier-backups/<timestamp>/` and deletes it. To keep one, put its folder here first:

```bash
cp -r ~/.claude/skills/<name> personal/
```
