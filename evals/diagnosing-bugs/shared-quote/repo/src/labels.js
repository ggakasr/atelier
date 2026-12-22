const { memo } = require('./memo');

// "A|B" + "C" and "A" + "B|C" are different labels.
const label = memo((left, right) => `<${left}> <${right}>`);

module.exports = { label };
