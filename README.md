# TEH Professional Tools

A product catalog and B2B quote-request app built with React, Vite, Express, TypeScript, and SQLite.

## Requirements

- Node.js and npm

## Run locally

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:3000`. The server initializes the SQLite database under `database/` on first run. Set `GEMINI_API_KEY` in `.env` to enable the Gemini matchmaker. Keep `.env` and local database files out of Git.

## Build and checks

```powershell
npm run build
npm run lint
```

`npm run start` serves the production build from `dist/` and the API from the Express server. Build first with `npm run build`.

## Configuration

- `PORT` sets the server port (default: `3000`).
- `DB_PATH` overrides the SQLite database location.
- `GEMINI_API_KEY` enables Gemini-powered recommendations.

Do not commit credentials or production customer data. Configure and secure administrative access before deploying this app for real users.

## Vercel

`vercel.json` configures Vercel to run `npm ci`, build the Vite frontend with `npm run build`, and publish `dist`. The Vite build can render the static frontend, but Vercel does not run this project's Express server or provide persistent SQLite storage through this configuration. API-backed features such as catalog data, registration/login, quote submissions, admin operations, and Gemini recommendations require a separately deployed backend and persistent database.

## GitHub Pages

The `Deploy static site to GitHub Pages` workflow builds and publishes the Vite frontend when changes are pushed to `main` or `master`. In the GitHub repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**. GitHub Pages only hosts the static frontend; Express API routes, SQLite storage, and Gemini server features require a separate backend host and database.

## Render full-stack deployment

`render.yaml` defines a full-stack Render service with the Express API, Vite frontend, and a persistent SQLite disk. Creating the service requires a Render account and a paid web-service plan because persistent disks are not available on free services. Create a Blueprint from this repository and wait for its first deployment before migrating data.

The local SQLite database is intentionally excluded from Git. To import its tables, including user accounts and product images, reveal `DATABASE_IMPORT_TOKEN` from the Render service's environment settings and use it locally:

```powershell
$env:DATABASE_IMPORT_TOKEN = "<value from Render>"
npm run migrate:remote -- https://<your-service>.onrender.com
Remove-Item Env:DATABASE_IMPORT_TOKEN
```

The migration sends a consistent SQLite backup directly over HTTPS; it does not create or commit a database export file. Passwords are hashed during import, and the import endpoint accepts only one successful migration. Remove `DATABASE_IMPORT_TOKEN` from Render after the import. Keep `SESSION_SECRET` private; Render generates it for the service.

The existing GitHub Pages site remains static. Use the Render service URL as the live app so frontend and API requests share the same origin. Browser-only data saved in `localStorage` is not part of the SQLite database migration.
