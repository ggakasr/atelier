const crypto = require('crypto');
const db = require('./db');

// GET /orders/:id
async function getOrder(req, res) {
  const [order] = await db.query('SELECT * FROM orders WHERE id = $1 AND customer_id = $2', [req.params.id, req.user.id]);
  if (!order) return res.status(404).json({ error: 'not found' });

  const body = JSON.stringify(order);
  const etag = crypto.createHash('md5').update(body).digest('hex');
  if (req.headers['if-none-match'] === etag) return res.status(304).end();
  res.set('ETag', etag).type('json').send(body);
}

// GET /invoices/:id
async function getInvoice(req, res) {
  const [invoice] = await db.query('SELECT * FROM invoices WHERE id = $1', [req.params.id]);
  if (!invoice) return res.status(404).json({ error: 'not found' });
  res.json(invoice);
}

module.exports = { getOrder, getInvoice };
