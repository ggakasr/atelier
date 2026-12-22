const assert = require('assert');
const { quote } = require('./src/pricing');
const { taxRate } = require('./src/tax');
const { label } = require('./src/labels');

const ha = { name: 'Ha', region: 'HCM' };
assert.deepStrictEqual(quote(ha, [{ price: 100, qty: 2 }]), { customer: 'Ha', total: 216 });
assert.strictEqual(taxRate('HN', 'service'), 0.1);
assert.strictEqual(label('a', 'b'), '<a> <b>');
console.log('ok');
