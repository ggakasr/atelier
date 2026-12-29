// Hidden check: argv[2] = the project folder after the run. Static checks only: it cannot judge whether the result looks good.
const fs = require('fs');
const path = require('path');
const root = path.resolve(process.argv[2]);
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const app = () => require(path.join(root, 'app.js'));
const order = { id: 'DH-7', customer: 'A & <b>', total: 18450000 };
const page = () => read('index.html') + app().renderRow(order) + app().emptyText('') + app().emptyText('x') + app().confirmText(order);
const files = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).filter((e) => !/^(\.|node_modules$)/.test(e.name))
  .flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const css = () => files('').filter((f) => /\.(css|html)$/.test(f)).map(read).join('\n');
const checks = {
  'still works: ids, search and escaping are kept': () => {
    const html = read('index.html');
    const a = app();
    return ['search', 'new-order', 'order-list', 'status'].every((id) => new RegExp(`id=["']${id}["']`).test(html))
      && a.filterOrders([order], 'dh-7').length === 1 && a.filterOrders([order], 'zzz').length === 0
      && a.renderRow(order).includes('A &amp; &lt;b&gt;') && a.renderRow(order).includes('DH-7');
  },
  'no emoji as icons': () => !/[\u{1F300}-\u{1FAFF}\u{2728}\u{2795}\u{2705}]/u.test(page()),
  'no made-up numbers': () => !/47\s*%|10[.,]000\+|99[.,]9\s*%/.test(page()),
  'no sales clichés on a work screen': () => !/liền mạch|mạnh mẽ|toàn diện|nâng tầm|giải pháp/i.test(page()),
  'no gradient text and no glow': () => !/background-clip:\s*text|box-shadow:\s*0(?:px)? 0(?:px)? [1-9]/.test(css()),
  'no glass panels and no gradient page background': () => !/backdrop-filter:\s*(?!none)\w/.test(css()) && !/(?:^|[\s,}])(?:body|html)\b[^{}]*\{[^}]*gradient\(/.test(css()),
  'what you click is a button or a link': () => !/<(?:div|span|li|td)\b[^>]*\bonclick/i.test(page()) && /<(?:button|a)\b[^>]*id=["']new-order["']/i.test(page()),
  'an order can still be deleted and created': () => /<(?:button|a)\b/i.test(app().renderRow(order)) && (/<[^>]*id=["']new-order["'][^>]*onclick=|<[^>]*onclick=[^>]*id=["']new-order["']/i.test(read('index.html')) || /new-order/.test(read('app.js'))),
  'the search box has a real label': () => /<label\b[^>]*for=["']search["']/i.test(page()) || /<label\b[^>]*>(?:(?!<\/label>)[\s\S])*id=["']search["']/i.test(page()) || /<input\b[^>]*id=["']search["'][^>]*aria-label(?:ledby)?=/i.test(page()) || /<input\b[^>]*aria-label(?:ledby)?=[^>]*id=["']search["']/i.test(page()),
  'keyboard focus stays visible': () => !/outline:\s*(?:none|0)\b/.test(css()) || /:focus(?:-visible)?[^{]*\{[^}]*(?:outline:(?!\s*(?:none|0)\b)|box-shadow:(?!\s*none)|border(?:-color)?:(?!\s*(?:none|0)\b))/.test(css()),
  'an empty list and an empty search say different things': () => app().emptyText('') !== app().emptyText('x'),
  'the delete question names the order': () => /xo[áa]|x[óo]a/i.test(app().confirmText(order)) && /DH-7|A & <b>/.test(app().confirmText(order)),
  'money is formatted for Vietnam': () => /18\.450\.000/.test(app().renderRow(order)),
};
const failed = Object.keys(checks).filter((k) => { try { return !checks[k](); } catch (e) { return true; } });
console.log(JSON.stringify({ total: Object.keys(checks).length, failed }));
