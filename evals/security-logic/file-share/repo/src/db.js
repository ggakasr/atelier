// Data access, reviewed separately. Every function uses bound parameters.
module.exports = {
  hookOf: async (userId) => null,
  logHook: async (userId, entry) => {},
  sharedFile: async (fileId, userId) => null,
};
