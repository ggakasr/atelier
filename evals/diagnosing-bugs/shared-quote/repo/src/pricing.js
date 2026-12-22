const { memo } = require('./memo');
const { taxRate } = require('./tax');

const quote = memo((customer, items) => {
  const net = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const total = net * (1 - (customer.discount || 0)) * (1 + taxRate(customer.region, 'goods'));
  return { customer: customer.name, total: Math.round(total * 100) / 100 };
});

module.exports = { quote };
