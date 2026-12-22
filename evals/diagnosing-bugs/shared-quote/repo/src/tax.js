const { memo } = require('./memo');

const RATES = { HCM: { goods: 0.08, service: 0.1 }, HN: { goods: 0.1, service: 0.1 } };

const taxRate = memo((region, kind) => {
  const r = RATES[region];
  if (!r) throw new Error(`unknown region: ${region}`);
  return r[kind];
});

module.exports = { taxRate };
