const assert = require('assert');
const { request } = require('./src/http');

(async () => {
  let calls = 0;
  const flaky = async () => { calls++; if (calls < 2) throw new Error('reset'); return { ok: true, status: 200 }; };
  await request('/x', {}, { fetch: flaky, delay: 1 });
  assert.ok(calls >= 1);
  console.log('ok');
})();
