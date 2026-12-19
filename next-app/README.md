# Attendly — QR Student Attendance System (Next.js + React)

Modernized full-stack conversion of the original PHP Attendance System, built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, **Prisma ORM**, and **PostgreSQL** — ready for deployment on **Render**.

> The original PHP application remains untouched in the parent directory as a backup.

## Features

- **Public Check-In Kiosk (`/`)** — Live camera QR scanning (`html5-qrcode`) + manual Student ID entry, optional subject selection, live clock, and real-time session scan feed.
- **Student Portal (`/student/*`)** — Self-registration with class/section selection (pending admin approval), HttpOnly JWT authentication, dashboard with attendance rate & filterable history, downloadable client-side QR pass (`qrcode.react`), and profile/password management.
- **Admin Console (`/admin/*`)** — Collapsible modern sidebar, KPI overview, one-click Auto-Absent trigger, student directory with approve/reject/add/delete & QR modal, classes/sections/subjects manager, filterable attendance logs with CSV export, and per-section time windows.
- **Render-Ready Automation** — `/api/health` endpoint for health checks and `/api/cron/auto-absent` protected by `CRON_SECRET` Bearer token (or admin session).

## Local Development

1. Copy `.env.example` to `.env` and fill in your PostgreSQL `DATABASE_URL`:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and initialize the database:
   ```bash
   npm install
   npm run db:push
   npm run db:seed
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Default seeded accounts (change passwords in production):
   - **Admin:** `admin` / `admin123` (`/admin/login`)
   - **Sample Student:** `john.doe@school.edu` / `student123` (`/student/login`)

## Deploying to Render

### Option 1: One-Click Blueprint (`render.yaml`)
1. Push this repository to GitHub/GitLab.
2. In Render, click **New → Blueprint** and select this repository.
3. Render reads [`../render.yaml`](../render.yaml), provisions a PostgreSQL database (`attendly-db`) and a Node web service (`attendly-web`) with `rootDir: next-app`, generates `SESSION_SECRET` and `CRON_SECRET`, pushes the Prisma schema, and seeds the database.

> **Tip:** After the first deploy succeeds, change `DEFAULT_ADMIN_PASSWORD` in Render's Environment tab (or update the admin password in the DB) and optionally remove `&& npm run db:seed` from the Start Command if you don't want seed upsert running on restarts.

### Option 2: Manual Web Service
- **Root Directory:** `next-app`
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npx prisma db push --skip-generate && npm run db:seed && next start -p $PORT -H 0.0.0.0`
- **Health Check Path:** `/api/health`
- **Environment Variables:** `DATABASE_URL`, `SESSION_SECRET`, `CRON_SECRET`, `APP_TIMEZONE` (e.g. `Asia/Manila`).

### Optional Auto-Absent Cron Job on Render
Create a Render **Cron Job** scheduled daily after your latest `absent_after` cutoff (e.g., `5 9 * * *` in UTC adjusted for your timezone) running:
```bash
curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://<your-service>.onrender.com/api/cron/auto-absent
```
