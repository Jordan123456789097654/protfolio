// Database initializer — runs schema.sql against Railway PostgreSQL
require('dotenv').config();
const { createPool, ensureSchema, getDatabaseUrl } = require('./lib/db');

async function initDB() {
  const url = getDatabaseUrl();
  if (!url) {
    console.error('✗ DATABASE_URL (or DATABASE_PRIVATE_URL) is not set.');
    process.exit(1);
  }

  const pool = createPool(url);
  try {
    console.log('Connecting to Railway PostgreSQL...');
    await ensureSchema(pool);
    console.log('✓ Database schema initialized successfully!');
  } catch (err) {
    console.error('✗ Failed to initialize database:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initDB();
