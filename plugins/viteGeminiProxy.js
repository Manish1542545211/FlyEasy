import { loadEnv } from 'vite';
import { createGeminiMiddleware } from '../server/geminiProxy.mjs';

/**
 * Wires the shared Gemini proxy into both the Vite dev server and `vite preview`
 * so local runs exercise the same code path as the production deployment.
 *
 * NOTE: `vite build` output is static. Production requires a real server-side
 * runtime (serverless function or Node host) that reuses
 * `server/geminiProxy.mjs`. Without it, the app degrades to deterministic
 * offline AI content by design.
 */
export function viteGeminiProxy() {
  function resolveApiKey() {
    const env = loadEnv('', process.cwd(), '');
    return (
      env.GEMINI_API_KEY ||
      env.VITE_GEMINI_API_KEY ||
      process.env.GEMINI_API_KEY ||
      process.env.VITE_GEMINI_API_KEY ||
      ''
    );
  }

  function resolveModel() {
    const env = loadEnv('', process.cwd(), '');
    return (
      env.GEMINI_MODEL ||
      env.VITE_GEMINI_MODEL ||
      process.env.GEMINI_MODEL ||
      process.env.VITE_GEMINI_MODEL ||
      'gemini-flash-lite-latest'
    );
  }

  const middleware = () => createGeminiMiddleware({ getApiKey: resolveApiKey, getModel: resolveModel });

  return {
    name: 'flyeasy-gemini-proxy',
    configureServer(server) {
      server.middlewares.use(middleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware());
    },
  };
}

export default viteGeminiProxy;
