const { readData, writeData } = require('./localStore');

const TABLE_TO_KEY = {
  site_config: 'config',
  contact_messages: 'messages'
};

function getTableRows(db, table) {
  if (table === 'site_config') {
    return db.config ? [db.config] : [];
  }
  const key = TABLE_TO_KEY[table] || table;
  if (!Array.isArray(db[key])) db[key] = [];
  return db[key];
}

function setTableRows(db, table, rows) {
  if (table === 'site_config') {
    db.config = rows[0] || {};
    return;
  }
  const key = TABLE_TO_KEY[table] || table;
  db[key] = rows;
}

function extractTableName(sql) {
  const m = sql.match(/(?:from|into|update)\s+(?:public\.)?([a-z_]+)/i);
  return m ? m[1].toLowerCase() : null;
}

function applyWhereId(rows, sql, params) {
  const m = sql.match(/where\s+id\s*=\s*\$(\d+)/i);
  if (!m) return rows;
  const idx = parseInt(m[1], 10) - 1;
  const targetId = params[idx];
  return rows.filter(r => String(r.id) === String(targetId));
}

function runLocalQuery(text, params = []) {
  const db = readData();
  const sql = text.trim();
  const lower = sql.toLowerCase();
  const table = extractTableName(lower);

  if (!table) return { rows: [], rowCount: 0 };

  // Handle COUNT(*) queries (e.g. analytics)
  if (/select\s+count\s*\(/i.test(lower)) {
    const rows = getTableRows(db, table);
    return { rows: [{ count: String(rows.length) }], rowCount: 1 };
  }

  // SELECT
  if (lower.startsWith('select')) {
    let rows = getTableRows(db, table);
    if (/where\s+id\s*=\s*\$/i.test(lower)) {
      rows = applyWhereId(rows, lower, params);
    } else if (/where\s+is_published\s*=\s*true/i.test(lower)) {
      rows = rows.filter(r => r.is_published !== false);
    } else if (/where\s+is_visible\s*=\s*true/i.test(lower)) {
      rows = rows.filter(r => r.is_visible !== false);
    } else if (/where\s+event_type\s*=\s*\$1/i.test(lower) && params[0]) {
      rows = rows.filter(r => r.event_type === params[0]);
    }
    return { rows, rowCount: rows.length };
  }

  // INSERT
  if (lower.startsWith('insert')) {
    const colMatch = sql.match(/\(([^)]+)\)\s*values\s*\(([^)]+)\)/i);
    if (!colMatch) return { rows: [], rowCount: 0 };

    const cols = colMatch[1].split(',').map(c => c.trim().replace(/"/g, ''));
    const valExprs = colMatch[2].split(',').map(v => v.trim());

    const rows = getTableRows(db, table);
    const maxId = rows.reduce((m, r) => Math.max(m, parseInt(r.id, 10) || 0), 0);
    const newRow = { id: maxId + 1, created_at: new Date().toISOString() };

    cols.forEach((col, i) => {
      const expr = valExprs[i] || '';
      const paramMatch = expr.match(/^\$(\d+)$/);
      if (paramMatch) {
        newRow[col] = params[parseInt(paramMatch[1], 10) - 1];
      } else if (expr === 'true') {
        newRow[col] = true;
      } else if (expr === 'false') {
        newRow[col] = false;
      } else if (/^'.*'$/.test(expr)) {
        newRow[col] = expr.slice(1, -1);
      }
    });

    rows.push(newRow);
    setTableRows(db, table, rows);
    writeData(db);
    return { rows: [newRow], rowCount: 1 };
  }

  // UPDATE
  if (lower.startsWith('update')) {
    const setMatch = sql.match(/set\s+([\s\S]+?)(?:\s+where\s+|\s+returning\s+|$)/i);
    if (!setMatch) return { rows: [], rowCount: 0 };

    const assignments = setMatch[1].split(',').map(s => s.trim());
    const rows = getTableRows(db, table);
    const whereMatch = sql.match(/where\s+id\s*=\s*\$(\d+)/i);
    const targetId = whereMatch ? params[parseInt(whereMatch[1], 10) - 1] : null;

    const updated = [];
    rows.forEach(row => {
      if (targetId !== null && String(row.id) !== String(targetId)) return;
      assignments.forEach(assign => {
        const eqIdx = assign.indexOf('=');
        if (eqIdx === -1) return;
        const col = assign.slice(0, eqIdx).trim().replace(/"/g, '');
        const expr = assign.slice(eqIdx + 1).trim();
        const pm = expr.match(/^\$(\d+)$/);
        if (pm) {
          row[col] = params[parseInt(pm[1], 10) - 1];
        } else if (expr === 'true') {
          row[col] = true;
        } else if (expr === 'false') {
          row[col] = false;
        }
      });
      updated.push(row);
    });

    setTableRows(db, table, rows);
    writeData(db);
    return { rows: updated, rowCount: updated.length };
  }

  // DELETE
  if (lower.startsWith('delete')) {
    const rows = getTableRows(db, table);
    const whereMatch = sql.match(/where\s+id\s*=\s*\$(\d+)/i);
    if (!whereMatch) return { rows: [], rowCount: 0 };
    const targetId = params[parseInt(whereMatch[1], 10) - 1];
    const remaining = rows.filter(r => String(r.id) !== String(targetId));
    const deletedCount = rows.length - remaining.length;
    setTableRows(db, table, remaining);
    writeData(db);
    return { rows: [], rowCount: deletedCount };
  }

  return { rows: [], rowCount: 0 };
}

async function safeQuery(pool, text, params = []) {
  if (pool) {
    try {
      return await pool.query(text, params);
    } catch (err) {
      console.warn('PostgreSQL query failed, using local store fallback:', err.message);
    }
  }
  return runLocalQuery(text, params);
}

function createLocalPoolShim() {
  return {
    isLocalFallback: true,
    query: async (text, params = []) => runLocalQuery(text, params)
  };
}

module.exports = { safeQuery, runLocalQuery, createLocalPoolShim };
