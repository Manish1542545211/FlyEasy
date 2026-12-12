import { createFlightMiddleware } from '../server/flightRoutes.mjs';
import { createGeminiMiddleware } from '../server/geminiProxy.mjs';

/**
 * Vercel serverless entry point for FlyEasy's backend.
 *
 * Locally, the Duffel flight API and the Gemini proxy run as Vite dev-server
 * middleware (see plugins/). On Vercel the build is static, so every /api/*
 * request is rewritten here (vercel.json) and handed to the same middleware.
 *
 * Secrets are read from Vercel environment variables, server-side only:
 *   DUFFEL_ACCESS_TOKEN, GEMINI_API_KEY, GEMINI_MODEL (optional)
 */
const flightMiddleware = createFlightMiddleware({
  getAccessToken: () => process.env.DUFFEL_ACCESS_TOKEN || '',
});

const geminiMiddleware = createGeminiMiddleware({
  getApiKey: () => process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '',
  getModel: () => process.env.GEMINI_MODEL || process.env.VITE_GEMINI_MODEL || 'gemini-flash-lite-latest',
});

/** Restore the original /api/... URL if the rewrite passed it as ?__path=... */
function originalUrl(req) {
  const raw = req.url || '/';
  if (raw.startsWith('/api/flights') || raw.startsWith('/api/gemini')) return raw;

  const parsed = new URL(raw, 'http://localhost');
  const path = parsed.searchParams.get('__path');
  if (!path) return raw;
  parsed.searchParams.delete('__path');
  const query = parsed.searchParams.toString();
  return `/api/${path.replace(/^\/+/, '')}${query ? `?${query}` : ''}`;
}

function notFound(res) {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ success: false, error: 'NOT_FOUND', message: 'Unknown API route' }));
}

export default async function handler(req, res) {
  req.url = originalUrl(req);
  await flightMiddleware(req, res, () =>
    geminiMiddleware(req, res, () => notFound(res))
  );
}
