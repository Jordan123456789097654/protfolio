// Restores a Supabase cluster backup JSON (public.<table> keys) or an
// /admin/export JSON (<table> keys) into Railway PostgreSQL safely.

const SUPPORTED_TABLES = [
  'site_config',
  'sections',
  'projects',
  'skills',
  'experience',
  'achievements',
  'certifications',
  'grades',
  'gallery',
  'testimonials',
  'social_links',
  'recommendations',
  'recommendation_requests',
  'faqs',
  'school_events',
  'busy_schedules',
  'meetings',
  'contact_messages',
  'spotify_auth',
  'analytics_events'
];

function coerceValue(val, dataType) {
  if (val === undefined || val === null) return null;

  if (dataType === 'boolean') {
    if (val === true || val === 't' || val === 'true' || val === 1 || val === '1') return true;
    if (val === false || val === 'f' || val === 'false' || val === 0 || val === '0') return false;
    return null;
  }

  if (dataType === 'integer' || dataType === 'bigint' || dataType === 'smallint') {
    if (val === '') return null;
    const n = parseInt(val, 10);
    return Number.isNaN(n) ? null : n;
  }

  if (
    dataType === 'timestamp without time zone' ||
    dataType === 'timestamp with time zone' ||
    dataType === 'date'
  ) {
    if (val === '') return null;
    return val;
  }

  return val;
}

function extractTableRows(backupData, tableName) {
  if (Array.isArray(backupData[`public.${tableName}`])) {
    return backupData[`public.${tableName}`];
  }
  if (Array.isArray(backupData[tableName])) {
    return backupData[tableName];
  }
  return null;
}

async function restoreBackup(pool, backupData) {
  if (!pool) throw new Error('PostgreSQL pool is not connected.');
  if (!backupData || typeof backupData !== 'object') {
    throw new Error('Invalid backup JSON object.');
  }

  const client = await pool.connect();
  const summary = {};

  try {
    await client.query('BEGIN');

    for (const table of SUPPORTED_TABLES) {
      const rows = extractTableRows(backupData, table);
      if (!rows) continue;

      // Inspect actual columns in PostgreSQL so unknown/extra backup columns are safely ignored
      const colRes = await client.query(
        `SELECT column_name, data_type
         FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = $1`,
        [table]
      );
      if (colRes.rows.length === 0) continue;

      const colTypes = new Map(colRes.rows.map(r => [r.column_name, r.data_type]));

      await client.query(`TRUNCATE TABLE ${table} RESTART IDENTITY CASCADE`);

      let inserted = 0;
      for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const cols = Object.keys(row).filter(c => colTypes.has(c));
        if (cols.length === 0) continue;

        const values = cols.map(c => coerceValue(row[c], colTypes.get(c)));
        const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(', ');
        const colList = cols.map(c => `"${c}"`).join(', ');

        await client.query(
          `INSERT INTO ${table} (${colList}) VALUES (${placeholders})`,
          values
        );
        inserted++;
      }

      // Reset serial sequence if table has an 'id' column
      if (colTypes.has('id')) {
        await client.query(
          `SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1), (SELECT COUNT(*) > 0 FROM ${table}))`,
          [table]
        );
      }

      summary[table] = inserted;
    }

    await client.query('COMMIT');
    return summary;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { restoreBackup, SUPPORTED_TABLES, coerceValue, extractTableRows };
