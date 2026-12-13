// CLI tool to import a Supabase or Portfolio backup JSON into Railway PostgreSQL
// Usage: npm run import-backup -- path/to/backup.json
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { createPool, ensureSchema, getDatabaseUrl } = require('./lib/db');
const { restoreBackup } = require('./lib/backupRestore');

async function main() {
  const fileArg = process.argv[2] || process.env.BACKUP_FILE_PATH;
  if (!fileArg) {
    console.error('Usage: node import-backup.js <path-to-backup.json>');
    process.exit(1);
  }

  const resolvedPath = path.resolve(fileArg);
  if (!fs.existsSync(resolvedPath)) {
    console.error(`✗ Backup file not found: ${resolvedPath}`);
    process.exit(1);
  }

  const url = getDatabaseUrl();
  if (!url) {
    console.error('✗ DATABASE_URL (or DATABASE_PRIVATE_URL) is not set.');
    process.exit(1);
  }

  const raw = fs.readFileSync(resolvedPath, 'utf8');
  const backupData = JSON.parse(raw);

  const pool = createPool(url);
  try {
    console.log('Ensuring schema exists on Railway PostgreSQL...');
    await ensureSchema(pool);

    console.log(`Restoring backup from ${path.basename(resolvedPath)}...`);
    const summary = await restoreBackup(pool, backupData);

    console.log('✓ Backup restored successfully:');
    for (const [table, count] of Object.entries(summary)) {
      console.log(`  - ${table}: ${count} row(s)`);
    }
  } catch (err) {
    console.error('✗ Backup restore failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
