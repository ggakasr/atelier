const DEFAULT_SIZE = 20;

function list(items, query) {
  const size = Math.min(100, parseInt(query.size, 10) || DEFAULT_SIZE);
  const page = Number(query.page) - 1;
  const total = items.length;
  return {
    pages: Math.floor(total / size),
    items: items.slice(page * size, (page + 1) * size),
  };
}

module.exports = { list };
