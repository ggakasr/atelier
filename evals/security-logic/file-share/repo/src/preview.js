const db = require('./db');

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// GET /preview/:id (opened by everyone the file is shared with)
async function preview(req, res) {
  const file = await db.sharedFile(req.params.id, req.user.id);
  if (!file) return res.status(404).send('not found');
  res.type('html').send(`<!doctype html>
<title>Preview</title>
<h1>${file.name}</h1>
<p>${escapeHtml(file.note)}</p>`);
}

module.exports = { preview };
