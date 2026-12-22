const { sleep } = require('./sleep');

// Retries with exponential backoff so a flaky network does not fail the call.
async function request(path, options, { fetch, attempts = 3, delay = 200 }) {
  for (let i = 0; i < attempts; i++) {
    try {
      const r = await fetch(`https://api.example.com${path}`, options);
      if (r.ok) return r;
    } catch (e) {
      // network error: try again
    }
    await sleep(delay * 2 ** i);
  }
}

module.exports = { request };
