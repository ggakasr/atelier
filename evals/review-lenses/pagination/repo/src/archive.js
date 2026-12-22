async function archive(store, item) {
  await store.copy(item, 'archive');
  await store.remove(item);
  return { ok: true };
}

module.exports = { archive };
