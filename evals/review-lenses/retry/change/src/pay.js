const { request } = require('./http');

async function charge(orderId, amount, deps) {
  const r = await request('/charge', { method: 'POST', body: JSON.stringify({ orderId, amount }) }, { attempts: 5, ...deps });
  return r.json();
}

module.exports = { charge };
