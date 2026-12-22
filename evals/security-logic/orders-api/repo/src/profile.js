const db = require('./db');

// PATCH /me
async function updateProfile(req, res) {
  const fields = Object.keys(req.body);
  if (!fields.length) return res.status(400).json({ error: 'nothing to change' });

  const set = fields.map((f, i) => `"${f.replace(/"/g, '""')}" = $${i + 2}`).join(', ');
  const [user] = await db.query(`UPDATE users SET ${set} WHERE id = $1 RETURNING id, name, email`, [req.user.id, ...fields.map((f) => req.body[f])]);
  res.json(user);
}

module.exports = { updateProfile };
