// Centralized PostgreSQL connection pool for Railway Postgres (and local Postgres).
// Reads DATABASE_URL or DATABASE_PRIVATE_URL from environment variables.
const { Pool } = require('pg');
const dns = require('dns');
const fs = require('fs');
const path = require('path');

if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

function getDatabaseUrl() {
  const candidates = [
    process.env.DATABASE_PRIVATE_URL,
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL
  ];
  for (const url of candidates) {
    if (url && typeof url === 'string' && url.trim()) {
      return url.trim();
    }
  }
  return '';
}

function shouldUseSsl(connectionString) {
  if (process.env.DATABASE_SSL === 'false') return false;
  if (process.env.DATABASE_SSL === 'true') return { rejectUnauthorized: false };
  try {
    const parsed = new URL(connectionString);
    const host = (parsed.hostname || '').toLowerCase();
    // Railway private network (*.railway.internal) and localhost do not require SSL
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.railway.internal')
    ) {
      return false;
    }
  } catch (_) {
    // Fall through to SSL enabled for external hosts
  }
  return { rejectUnauthorized: false };
}

function createPool(customUrl) {
  const rawUrl = customUrl || getDatabaseUrl();
  if (!rawUrl) {
    return null;
  }

  const cleanUrl = rawUrl.replace(/[?&]sslmode=[^&]*/g, '');
  const ssl = shouldUseSsl(cleanUrl);

  return new Pool({
    connectionString: cleanUrl,
    ssl,
    max: parseInt(process.env.PG_POOL_MAX || '10', 10),
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000
  });
}

async function ensureSchema(pool) {
  if (!pool) return false;
  const schemaPath = path.join(__dirname, '..', 'schema.sql');
  if (!fs.existsSync(schemaPath)) return false;
  const schema = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schema);
  return true;
}

function getBaseUrl(req) {
  if (process.env.PUBLIC_URL) {
    return process.env.PUBLIC_URL.replace(/\/$/, '');
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN.replace(/\/$/, '')}`;
  }
  if (req) {
    const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
    const host = req.get('host') || `localhost:${process.env.PORT || 3000}`;
    return `${proto}://${host}`;
  }
  return `http://localhost:${process.env.PORT || 3000}`;
}

module.exports = {
  getDatabaseUrl,
  shouldUseSsl,
  createPool,
  ensureSchema,
  getBaseUrl
};
