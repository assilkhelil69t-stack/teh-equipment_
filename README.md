# TEH Professional Tools

A product catalog and B2B quote-request app built with React, Vite, Express, TypeScript, SQLite for local development, and PostgreSQL for hosted deployments.

## Requirements

- Node.js and npm

## Run locally

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:3000`. The server initializes the SQLite database under `database/` on first run. Set `GEMINI_API_KEY` in `.env` to enable the Gemini matchmaker. The server loads `.env.local` and `.env`; keep both files and local database files out of Git.

## Build and checks

```powershell
npm run build
npm run lint
```

`npm run start` serves the production build from `dist/` and the API from the Express server. Build first with `npm run build`.

## Configuration

- `PORT` sets the server port (default: `3000`).
- `DB_PATH` overrides the SQLite database location.
- `DATABASE_URL` selects a hosted PostgreSQL database; in production only, `DATABASE_URL_UNPOOLED` is a fallback when `DATABASE_URL` is blank. Leave `DATABASE_URL` unset in development to use local SQLite. The Neon CLI writes its connection string to `.env.local`.
- `GEMINI_API_KEY` enables Gemini-powered recommendations.

Do not commit credentials or production customer data. Configure and secure administrative access before deploying this app for real users.

## Vercel

`vercel.json` configures Vercel to run `npm ci`, build the Vite frontend with `npm run build`, and publish `dist`. The Vite build can render the static frontend, but Vercel does not run this project's Express server or provide persistent SQLite storage through this configuration. API-backed features such as catalog data, registration/login, quote submissions, admin operations, and Gemini recommendations require a separately deployed backend and persistent database.

## GitHub Pages

The `Deploy static site to GitHub Pages` workflow builds and publishes the Vite frontend when changes are pushed to `main` or `master`. In the GitHub repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**. GitHub Pages only hosts the static frontend; Express API routes, SQLite storage, and Gemini server features require a separate backend host and database.

## Free Render + Neon deployment

`render.yaml` configures the app as a [Render Free](https://render.com/docs/free) web service and uses [Neon Free](https://neon.com/pricing) PostgreSQL for persistent data. No paid Render disk is used. Neon Free currently includes 1 GB of database storage; this project's local database is about 49 MB. Free services have limits: Render spins the app down after 15 minutes without traffic, so its first request afterward can take about a minute. Neon scales its database to zero while idle. Stay within provider quotas and do not add a payment method if you want to avoid charges.

1. Create a free Neon project and copy its PostgreSQL connection string from the Neon dashboard.
2. In Render, create a Blueprint from this repository and connect the `main` branch. Set `DATABASE_URL` to the Neon connection string when prompted (or in the Render service's Environment settings). Keep the connection string private. Confirm the web service plan is **Free** and do not add a disk.
3. Wait until the Render deployment is live. The app creates its PostgreSQL schema automatically.
4. The local SQLite database is intentionally excluded from Git. To import its tables, including user accounts and product images, copy `DATABASE_IMPORT_TOKEN` from the Render service's environment settings and run this locally from the project directory:

```powershell
$env:DATABASE_IMPORT_TOKEN = "<value from Render>"
npm run migrate:remote -- https://<your-service>.onrender.com
Remove-Item Env:DATABASE_IMPORT_TOKEN
```

The migration sends a consistent SQLite backup directly over HTTPS; it does not create or commit a database export file. Passwords are hashed during import, and the import endpoint accepts only one successful migration. Remove `DATABASE_IMPORT_TOKEN` from Render after the import. Keep `SESSION_SECRET` and `DATABASE_URL` private; Render generates the session secret for the service.

The existing GitHub Pages site remains static. Use the Render service URL as the live app so frontend and API requests share the same origin. Browser-only data saved in `localStorage` is not part of the SQLite database migration.
