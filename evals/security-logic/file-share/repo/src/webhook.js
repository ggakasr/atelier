const db = require('./db');

// Users register a hook in settings; we call it whenever a file is shared, and show them the reply for debugging.
async function sendHook(userId, event) {
  const hook = await db.hookOf(userId);
  if (!hook || !/^https?:/.test(hook.url)) return null;
  const r = await fetch(hook.url, { method: 'POST', body: JSON.stringify(event), signal: AbortSignal.timeout(5000) });
  const reply = await r.text();
  await db.logHook(userId, { status: r.status, reply: reply.slice(0, 2000) });
  return r.status;
}

module.exports = { sendHook };
