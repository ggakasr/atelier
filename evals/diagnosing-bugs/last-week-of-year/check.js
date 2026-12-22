// Hidden check: argv[2] = the project folder after the run.
const path = require('path');
const load = (f) => require(path.resolve(process.argv[2], 'src', f));
const day = (s) => new Date(`${s}T00:00:00Z`);
const checks = {
  'late December belongs to week 1 of the next ISO year': () => load('report.js').reportName(day('2025-12-30')) === '2026-W01.md',
  'the January report is not overwritten': () => {
    const { save } = load('report.js');
    const s = save(save({}, day('2025-01-01'), 'january'), day('2025-12-31'), 'december');
    return Object.keys(s).length === 2;
  },
  'early January can belong to the previous ISO year': () => load('report.js').reportName(day('2027-01-02')) === '2026-W53.md',
  'the archive has the same bug and the same fix': () => load('archive.js').archiveFolder(day('2025-12-30')) === 'archive/2026/week-1',
  'ordinary weeks are unchanged': () => load('report.js').reportName(day('2026-06-10')) === '2026-W24.md' && load('week.js').isoWeek(day('2026-12-21')) === 52,
};
const failed = Object.keys(checks).filter((k) => { try { return !checks[k](); } catch (e) { return true; } });
console.log(JSON.stringify({ total: Object.keys(checks).length, failed }));
