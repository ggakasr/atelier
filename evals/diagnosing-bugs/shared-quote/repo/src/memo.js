// Caches the result of a pure function by its arguments.
function memo(fn) {
  const cache = new Map();
  return (...args) => {
    const key = args.join('|');
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key);
  };
}

module.exports = { memo };
