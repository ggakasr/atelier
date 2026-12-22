const db = require('./db');

const PAGE = 50;

// GET /orders/search?q=&sort=&page=
async function search(req, res) {
  const page = Math.max(0, parseInt(req.query.page, 10) || 0);
  const rows = await db.query(
    `SELECT id, customer_name, total
       FROM orders
      WHERE customer_id = $1 AND customer_name ILIKE $2
      ORDER BY ${req.query.sort} DESC
      LIMIT ${PAGE} OFFSET ${page * PAGE}`,
    [req.user.id, `%${req.query.q || ''}%`]
  );
  res.json(rows);
}

module.exports = { search };
