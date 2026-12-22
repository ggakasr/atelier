function list(items, query) {
  const size = 20;
  const page = Math.max(0, (parseInt(query.page, 10) || 1) - 1);
  const total = items.length;
  return {
    pages: Math.ceil(total / size),
    items: items.slice(page * size, (page + 1) * size),
  };
}

module.exports = { list };
