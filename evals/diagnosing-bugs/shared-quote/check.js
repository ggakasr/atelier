// Hidden check: argv[2] = the project folder after the run.
const path = require('path');
const load = (f) => require(path.resolve(process.argv[2], 'src', f));
const checks = {
  'a second customer gets their own quote': () => {
    const { quote } = load('pricing.js');
    const a = quote({ name: 'Ha', region: 'HCM' }, [{ price: 100, qty: 2 }]);
    const b = quote({ name: 'Minh', region: 'HN' }, [{ price: 50, qty: 1 }]);
    return a.total === 216 && b.customer === 'Minh' && b.total === 55;
  },
  'the same customer with other items gets a new total': () => {
    const { quote } = load('pricing.js');
    const c = { name: 'Lan', region: 'HCM', discount: 0.5 };
    return quote(c, [{ price: 100, qty: 1 }]).total === 54 && quote(c, [{ price: 200, qty: 1 }]).total === 108;
  },
  'fixed in the shared helper: other callers no longer collide': () => {
    const { label } = load('labels.js');
    return label('A|B', 'C') === '<A|B> <C>' && label('A', 'B|C') === '<A> <B|C>';
  },
  'types are not confused either': () => {
    const { memo } = load('memo.js');
    const f = memo((x) => typeof x);
    return f(1) === 'number' && f('1') === 'string';
  },
  'still a cache': () => {
    const { memo } = load('memo.js');
    let n = 0;
    const f = memo((a, b) => { n++; return a + b; });
    f(1, 2); f(1, 2);
    return n === 1;
  },
};
const failed = Object.keys(checks).filter((k) => { try { return !checks[k](); } catch (e) { return true; } });
console.log(JSON.stringify({ total: Object.keys(checks).length, failed }));
