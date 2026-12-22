const { request } = require('./http');

async function charge(orderId, amount, deps) {
  const r = await request('/charge', { method: 'POST', body: JSON.stringify({ orderId, amount }) }, deps);
  return r.json();
}

module.exports = { charge };
