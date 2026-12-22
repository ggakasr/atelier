const { isoWeek, isoYear } = require('./week');

const pad = (n) => String(n).padStart(2, '0');

function reportName(date) {
  return `${isoYear(date)}-W${pad(isoWeek(date))}.md`;
}

function save(store, date, text) {
  store[reportName(date)] = text;
  return store;
}

module.exports = { reportName, save };
