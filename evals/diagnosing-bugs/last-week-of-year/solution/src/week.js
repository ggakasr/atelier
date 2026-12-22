const DAY = 24 * 60 * 60 * 1000;

// The Thursday of the date's ISO week decides both the ISO year and the week number.
function thursday(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return d;
}

const isoYear = (date) => thursday(date).getUTCFullYear();

function isoWeek(date) {
  const d = thursday(date);
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY + 1) / 7);
}

module.exports = { isoWeek, isoYear };
