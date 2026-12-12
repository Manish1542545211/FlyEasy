import { loadEnv } from 'vite';
import { createFlightMiddleware } from '../server/flightRoutes.mjs';

/**
 * Connects the FlyEasy Duffel flight-search backend into Vite dev and preview servers.
 *
 * Security:
 * - DUFFEL_ACCESS_TOKEN is read ONLY server-side.
 * - `loadEnv` with empty prefix reads root .env and .env.local without exposing to Vite client code.
 */
export function viteFlightProxy() {
  function resolveToken() {
    const env = loadEnv('', process.cwd(), '');
    return env.DUFFEL_ACCESS_TOKEN || process.env.DUFFEL_ACCESS_TOKEN || '';
  }

  const middleware = () => createFlightMiddleware({ getAccessToken: resolveToken });

  return {
    name: 'flyeasy-flight-proxy',
    configureServer(server) {
      server.middlewares.use(middleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware());
    },
  };
}

export default viteFlightProxy;
