async function request(path, options, { fetch }) {
  const r = await fetch(`https://api.example.com${path}`, options);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
}

module.exports = { request };
