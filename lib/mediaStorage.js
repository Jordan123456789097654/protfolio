// Media storage backed by Railway PostgreSQL (uploaded_media table) with
// local disk / Railway Volume fallback so uploaded images survive redeploys.
const fs = require('fs');
const path = require('path');

const UPLOADS_DIR = process.env.RAILWAY_VOLUME_MOUNT_PATH
  ? path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, 'uploads')
  : path.join(__dirname, '..', 'public', 'uploads');

function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function safeExtension(originalName) {
  const ext = (originalName || '').split('.').pop();
  const cleaned = (ext || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return cleaned || 'jpg';
}

async function uploadImage(buffer, originalName, mimetype, pool = null) {
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExtension(originalName)}`;
  const mime = mimetype || 'application/octet-stream';

  if (pool) {
    try {
      await pool.query(
        `INSERT INTO uploaded_media (filename, mimetype, size_bytes, data)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (filename) DO UPDATE SET data = EXCLUDED.data, mimetype = EXCLUDED.mimetype, size_bytes = EXCLUDED.size_bytes`,
        [filename, mime, buffer.length, buffer]
      );
      return `/uploads/${filename}`;
    } catch (err) {
      console.warn('Postgres media upload failed, falling back to local disk:', err.message);
    }
  }

  ensureUploadsDir();
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

async function getMediaBuffer(filename, pool = null) {
  const cleanName = path.basename(filename);

  // Check local disk / volume first
  const localPath = path.join(UPLOADS_DIR, cleanName);
  if (fs.existsSync(localPath)) {
    return { buffer: fs.readFileSync(localPath), mimetype: null, filePath: localPath };
  }

  if (pool) {
    const { rows } = await pool.query(
      'SELECT mimetype, data FROM uploaded_media WHERE filename = $1 LIMIT 1',
      [cleanName]
    );
    if (rows.length > 0) {
      return { buffer: rows[0].data, mimetype: rows[0].mimetype, filePath: null };
    }
  }

  return null;
}

async function listMedia(pool = null) {
  const byName = new Map();

  if (pool) {
    try {
      const { rows } = await pool.query(
        'SELECT filename, mimetype, size_bytes, created_at FROM uploaded_media ORDER BY created_at DESC'
      );
      for (const row of rows) {
        byName.set(row.filename, {
          filename: row.filename,
          url: `/uploads/${row.filename}`,
          size: row.size_bytes,
          mimetype: row.mimetype,
          createdAt: row.created_at
        });
      }
    } catch (err) {
      console.warn('listMedia DB query failed:', err.message);
    }
  }

  if (fs.existsSync(UPLOADS_DIR)) {
    for (const file of fs.readdirSync(UPLOADS_DIR)) {
      if (!byName.has(file)) {
        const stats = fs.statSync(path.join(UPLOADS_DIR, file));
        byName.set(file, {
          filename: file,
          url: `/uploads/${file}`,
          size: stats.size,
          createdAt: stats.birthtime || stats.mtime
        });
      }
    }
  }

  return Array.from(byName.values());
}

async function deleteMedia(filename, pool = null) {
  const cleanName = path.basename(filename);
  let deleted = false;

  if (pool) {
    try {
      const res = await pool.query('DELETE FROM uploaded_media WHERE filename = $1', [cleanName]);
      if (res.rowCount > 0) deleted = true;
    } catch (err) {
      console.warn('deleteMedia DB query failed:', err.message);
    }
  }

  const filePath = path.join(UPLOADS_DIR, cleanName);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    deleted = true;
  }

  return deleted;
}

module.exports = {
  UPLOADS_DIR,
  ensureUploadsDir,
  uploadImage,
  getMediaBuffer,
  listMedia,
  deleteMedia
};
