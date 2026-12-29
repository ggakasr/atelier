# Skill evals

Does a skill earn its tokens? `scripts/eval-skills.js` gives Claude the same task twice, once with the skill and once
as a plain request, grades both against known answers and compares score and cost.

```
node scripts/eval-skills.js                                         # check the cases, show the plan; free
node scripts/eval-skills.js --run --repeat 1 --skill diagnosing-bugs   # cheap first look: 4 runs
node scripts/eval-skills.js --run --repeat 5                        # what to run before deleting a skill
```

**`--run` uses your own Claude Code usage.** The script prints the number of runs and the highest possible cost first,
and each run stops at `--max-usd` (default $1). Results go to `reports/evals/`, which git ignores.

## Reading the result

- Both arms run in a throwaway copy of the case, without your settings, hooks, plugins or MCP servers.
- A score gap under 0.1 is not a difference. Three runs per case are a first look, five or more a basis for a decision.
- "No clear gain" in these cases means the skill did not help **here**. Two cases per skill do not cover everything a
  skill is for, so add one from your own work before you delete it.

## Adding a case

`evals/<skill>/<case>/case.json` holds `skill`, `kind` and `prompt`. The prompt must not name the skill or hint at the
answer. Leave comments that give the answer away out of `repo/`. The free run checks every case.

- **`"kind": "fix"`**: `repo/` is the broken project and `solution/` one correct fix. `check.js <folder>` is hidden from
  Claude and prints `{"total": n, "failed": ["..."]}`. It must fail on `repo/` and pass with `solution/` applied.
- **`"kind": "review"`**: `planted` lists the real bugs (`file`, `anchor` = a piece of the line, `match` = a regex the
  finding must contain) and `decoys` the lines that look wrong and are not (`match` optional). An optional `change/` is copied over the
  commit, so the case is about an uncommitted diff.
