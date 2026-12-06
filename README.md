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
