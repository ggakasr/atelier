const jwt = require('jsonwebtoken');

// Puts the signed-in user on req.user: { id, role }
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!token) return res.status(401).json({ error: 'sign in first' });

  const claims = jwt.decode(token);
  if (!claims || claims.exp * 1000 < Date.now()) return res.status(401).json({ error: 'session expired' });

  req.user = { id: claims.sub, role: claims.role };
  next();
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'admins only' });
  next();
}

module.exports = { auth, adminOnly };
