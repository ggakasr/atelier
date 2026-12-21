# Optional `sdd-*` Spec-Kit Lane

Atelier keeps one default workflow lane (`ba-flow-logic` → `ui-design-logic` → `work-order` → `builder` → `review-lenses` → `ui-ux-triage`) plus `sdd-converge` in core `skills/` (referenced by `work-order`).

These 10 skills ported from [github/spec-kit](https://github.com/github/spec-kit) (MIT; see each folder's `LICENSE-spec-kit.md`) live here so they do not add ~4.4k characters of unused descriptions to every session:

- `sdd-assess`, `sdd-constitution`, `sdd-specify`, `sdd-clarify`, `sdd-plan`, `sdd-checklist`, `sdd-tasks`, `sdd-analyze`, `sdd-implement`, `sdd-bug`

## Enable when needed

```powershell
# Windows PowerShell
.\install.ps1 -WithSdd
```

```bash
# macOS / Linux / Git Bash
./install.sh --with-sdd
```

## Optional router rules

To auto-route prompts for these skills, merge the entries from [router-rules.json](router-rules.json) into `~/.atelier/router-rules.json` (read by `hooks/skill-router.js` when present).
