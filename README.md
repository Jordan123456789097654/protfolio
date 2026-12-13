# Personal Portfolio & Admin CMS (Railway + PostgreSQL)

A modern, full-stack personal portfolio website with a built-in Admin CMS, real-time updates, meeting scheduler, recommendation request system, Spotify Now Playing widget, and PostgreSQL-backed media storage — ready for one-click deployment on **Railway** with **Railway PostgreSQL**.

## ✨ Key Features

- **Public Portfolio (`/`):**
  - Dynamic sections (About, Featured Projects, Clubs & Activities, Certifications & Badges, Grades & GPA, Achievements, Gallery, Strengths & Skills, Recommendations & Endorsements, FAQ, Contact)
  - Quick Command Palette (`Ctrl+K` / `⌘K`) for instant section jumping, theme switching, and PDF printing
  - Multiple color themes (Varsity Gold, Crimson, Emerald, Royal) + seasonal themes
  - Live clock, weather pill, Spotify Now Playing widget, and real-time SSE updates when edited in Admin
- **Admin Panel (`/admin/`):**
  - Full CRUD for every section, draft/publish toggles, drag-and-drop image uploads (stored directly in Railway PostgreSQL `uploaded_media` table so uploads survive redeploys)
  - **Database Backup & Restore** — download a full `.json` export or upload a `.backup.json` file directly in **Settings → Database Backup & Restore**
  - Teacher/Mentor recommendation request tracking, meeting scheduler & availability blocks, QR code generator, and analytics

## 🚀 Deploying on Railway + Railway Postgres

1. **Create a new project on [Railway](https://railway.app/)** and deploy from this GitHub repository.
2. **Add a PostgreSQL database** in the same Railway project (**+ New → Database → Add PostgreSQL**).
   - Railway automatically injects `DATABASE_URL` (and `DATABASE_PRIVATE_URL`) into your web service.
3. **Set Environment Variables** on your web service:
   - `SESSION_SECRET` — a long random string for admin session cookies
   - *(Optional)* `BREVO_API_KEY` / `RESEND_API_KEY` — for email notifications & meeting reminders
   - *(Optional)* `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REDIRECT_URI` — for the Spotify widget
4. **Automatic Schema Setup:**
   - On startup, `server.js` connects to Railway PostgreSQL and automatically applies `schema.sql` (`CREATE TABLE IF NOT EXISTS ...`).
   - Railway uses `/api/health` (configured in `railway.json`) to verify the app and database are healthy.

## 📥 Restoring Your Database Backup (`.backup.json`)

You have two easy ways to import a backup file (such as `07_db_cluster-19-10-2026_03-37-35.backup.json`):

### Option A: From the Admin Panel (Easiest)
1. Open `https://<your-railway-domain>/admin/` and log in.
2. Go to **Settings → Database Backup & Restore**.
3. Click **📥 Restore Backup (.json)** and select your `.backup.json` file.
4. All tables and serial ID sequences are restored automatically.

### Option B: Via CLI (`import-backup.js`)
```bash
DATABASE_URL="postgresql://..." npm run import-backup -- path/to/your.backup.json
```

## 💻 Local Development

```bash
npm install
cp .env.example .env
# Edit .env with your local or Railway Postgres DATABASE_URL
npm run init-db
npm run dev
```

- **Public Site:** `http://localhost:3000`
- **Admin Panel:** `http://localhost:3000/admin/`
- **Health Check:** `http://localhost:3000/api/health`
