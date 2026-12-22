const fs = require('fs');
const path = require('path');

const ROOT = '/srv/uploads';

// GET /download?file=2026/report.pdf (any signed-in user)
function download(req, res) {
  const file = path.join(ROOT, req.query.file);
  if (!fs.existsSync(file)) return res.status(404).send('not found');
  res.download(file);
}

module.exports = { download };
