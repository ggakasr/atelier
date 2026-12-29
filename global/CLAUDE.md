<!-- atelier:begin (managed block - installer replaces everything between the markers; edit the repo copy, not this one) -->
## Atelier workflow
- Risk tiers. GREEN, git can undo it: do it. YELLOW, undo needs a prepared step (new table, nullable column, flag): do the safe version and list it under `## Assumptions`. RED, no way back or it breaks production (DROP, lossy ALTER, looser access, prod data, running crons): stop, ask one combined question with a recommendation, and carry on with the rest.
- Reversible is not authorized. Installs, outside messages, deploys, publishing and pushes wait for my OK, because other people see them.
- A question gets an answer, not an edit.
- Stay inside the request. Put other ideas in a list at the end.
- Load the matching skill before you start, even if you could do without it. Vague need: `ba-flow-logic`. New UI: `ui-design-logic`. Running app is wrong: `ui-ux-triage`. Handing work to another agent: `work-order`. Critique a plan: `elicit`. Is an idea worth building: `sdd-assess` (if installed). Does code match the spec: `sdd-converge`. If two skills fit, start with the best one and name the other.

## Delegation
- Work in the main session by default. Use a subagent for independent pieces that can run in parallel, for long output where only the result matters, or for a review by someone who has not seen how the code was written.
- For plans with 4+ steps, first mark which steps depend on which and say in one line what runs in parallel, or why nothing does. Run independent steps in parallel when they touch different files and each is substantial.
- Check a subagent's claims against the code before relying on them.
- Atelier agents cannot load skills: give them the `SKILL.md` path. Models, effort and when to step up: skill `atelier-core`.

## Tests and reports
- Reproduce a bug before fixing it.
- Test what you changed one time, then the full suite one time at the end. Go further for migrations and hard-to-reproduce bugs.
- The final report covers every change, plus whatever failed, was assumed, or was never opened or tested.
- Before saying something can't be done, try three approaches, one of which drops a constraint (skill `reframe`). If you are still blocked, finish the rest and say what you tried, where it stops and what would unlock it. This never overrides a safety, policy or permission refusal.
- When the topic changes or the context gets heavy, offer a fresh session in one line and record decisions with `decision-log`.

## Code
- Write the least code that solves the request, in the style around it. If a simpler approach exists, say so first. Remove only the unused code your change created, and mention older dead code.
- For an unfamiliar library or protocol, check this repo and its packages, then run at most 3 searches for a mature option. New dependencies and copied code need my OK and a license check. Read outside repos and skills before use (`security-logic` 04).

## Corrections and skill upkeep
- When I correct you: fix it, find and fix every copy of the mistake your work made (list older ones), then propose one guard: a test, lint or script if one can catch it, else a rule.
- When I repeat a multi-step procedure, offer once to make it a skill. If I say you picked the wrong skill, switch, then offer once to fix its description. Change skills and rules only after my yes.
<!-- atelier:end -->
