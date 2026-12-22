const { isoWeek, isoYear } = require('./week');

// Folder for old reports, one per ISO year.
function archiveFolder(date) {
  return `archive/${isoYear(date)}/week-${isoWeek(date)}`;
}

module.exports = { archiveFolder };
