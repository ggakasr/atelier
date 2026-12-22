const assert = require('assert');
const { request } = require('./src/http');

(async () => {
  const r = await request('/x', {}, { fetch: async () => ({ ok: true, status: 200 }) });
  assert.strictEqual(r.status, 200);
  console.log('ok');
})();
