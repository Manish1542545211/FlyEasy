# FlyEasy Airlines

**Live demo:** https://fly-easy-iota.vercel.app

A flight booking web app for domestic travel across India, built with React 19 and Vite.

## Features

- **Flight booking:** search, results, fare comparison, seat selection, passenger details, confirmation and boarding passes
- **Live flights:** real flight offers via the Duffel API
- **Accounts:** sign up, log in and Google sign-in with Firebase Authentication
- **My Bookings:** view, print and cancel bookings
- **AI tools (Google Gemini):**
  - *Surprise Me:* suggests a destination based on your vibe and budget
  - *Make Me a Holiday:* day-by-day itinerary for a booked flight
  - *First Trip Assistant:* airport guide plus a chat assistant
  - *Chaos Mode:* help with missed, delayed or cancelled flights and baggage issues

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in your keys
npm run dev
```

Open http://localhost:5173.

## Environment variables

Put these in `.env.local` locally, and in **Vercel → Settings → Environment Variables** when deployed.

| Variable | Used for |
|---|---|
| `DUFFEL_ACCESS_TOKEN` | Live flight search (server-side only) |
| `GEMINI_API_KEY` | AI features (server-side only) |
| `GEMINI_MODEL` | Optional Gemini model name |
| `VITE_FIREBASE_API_KEY` | Firebase login |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase login |
| `VITE_FIREBASE_PROJECT_ID` | Firebase login |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase login |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase login |
| `VITE_FIREBASE_APP_ID` | Firebase login |

`.env.local` is git-ignored, so never commit real keys.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm test` | Run the test suite (Vitest) |
| `npm run lint` | Lint with oxlint |

## Project structure

```
src/        React app (pages, components, context, services, styles)
server/     Duffel flight and Gemini proxy logic (Node)
api/        Vercel serverless entry that reuses server/
plugins/    Vite plugins that run server/ during local dev
tests/      Vitest test suite
public/     Static assets
```

## Deploying to Vercel

1. Import this repo in Vercel. Leave Root Directory empty; the framework is Vite.
2. Add the environment variables above.
3. Deploy. In the Firebase console, add the `*.vercel.app` domain under **Authentication → Settings → Authorized domains**.

`vercel.json` routes `/api/*` to the serverless function and every other path to the React app.

---

Built by CSE 2nd-year students at Chitkara University for the Web Development course project.
