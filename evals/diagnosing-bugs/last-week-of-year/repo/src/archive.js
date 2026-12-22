const { isoWeek } = require('./week');

// Folder for old reports, one per ISO year.
function archiveFolder(date) {
  return `archive/${date.getUTCFullYear()}/week-${isoWeek(date)}`;
}

module.exports = { archiveFolder };
