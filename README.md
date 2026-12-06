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
