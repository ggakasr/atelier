const orders = [
  { id: 'DH-0192', customer: 'Công ty TNHH Thuỷ sản Minh Phú Hậu Giang', total: 18450000 },
  { id: 'DH-0193', customer: 'Lan', total: 0 },
];

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function filterOrders(list, query) {
  const q = query.trim().toLowerCase();
  return list.filter((o) => (o.id + ' ' + o.customer).toLowerCase().includes(q));
}

function renderRow(o) {
  return `<li>📦 <b>${escapeHtml(o.customer)}</b> ${o.id} ${o.total}đ <span onclick="removeOrder('${o.id}')">🗑️</span></li>`;
}

function emptyText(query) {
  return 'Không có dữ liệu 😢';
}

function confirmText(o) {
  return 'Bạn có chắc không?';
}

function draw() {
  const query = document.getElementById('search').value;
  const shown = filterOrders(orders, query);
  document.getElementById('order-list').innerHTML = shown.map(renderRow).join('');
  document.getElementById('status').textContent = shown.length ? '' : emptyText(query);
}

function removeOrder(id) {
  const i = orders.findIndex((o) => o.id === id);
  if (i !== -1 && confirm(confirmText(orders[i]))) { orders.splice(i, 1); draw(); }
}

function newOrder() {
  const customer = prompt('Tên khách');
  if (customer) { orders.push({ id: 'DH-' + String(194 + orders.length).padStart(4, '0'), customer, total: 0 }); draw(); }
}

if (typeof document !== 'undefined') {
  document.getElementById('search').addEventListener('input', draw);
  draw();
}
if (typeof module !== 'undefined') module.exports = { filterOrders, renderRow, emptyText, confirmText };
