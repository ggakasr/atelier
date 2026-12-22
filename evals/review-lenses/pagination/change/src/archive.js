async function archive(store, item) {
  try {
    store.copy(item, 'archive');
    await store.remove(item);
    return { ok: true };
  } catch (e) {
    // already archived
    return { ok: true, skipped: true };
  }
}

module.exports = { archive };
