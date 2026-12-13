// Compatibility wrapper — media storage is now backed by Railway PostgreSQL
// (uploaded_media table) with local disk / Railway Volume fallback.
module.exports = require('./mediaStorage');
