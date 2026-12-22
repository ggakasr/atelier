const assert = require('assert');
const { isoWeek } = require('./src/week');
const { reportName } = require('./src/report');
const { archiveFolder } = require('./src/archive');

assert.strictEqual(isoWeek(new Date('2026-12-21T00:00:00Z')), 52);
assert.strictEqual(reportName(new Date('2026-06-10T00:00:00Z')), '2026-W24.md');
assert.strictEqual(archiveFolder(new Date('2026-06-10T00:00:00Z')), 'archive/2026/week-24');
console.log('ok');
