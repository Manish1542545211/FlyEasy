// Shared, environment-agnostic Gemini proxy implementation.
//
// Used by:
//   - plugins/viteGeminiProxy.js  (dev server + `vite preview` middleware)
//   - production serverless functions / any Node host
//
// Security guarantees enforced here:
//   - the API key never leaves the server process (it is never echoed back)
//   - upstream provider error text is never forwarded to the browser
//   - request bodies are size limited and strictly validated
//   - requests are bounded by a timeout, and responses are marked no-store

export const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
export const MAX_PROMPT_LENGTH = 16000;
export const MAX_BODY_BYTES = 256 * 1024;
export const REQUEST_TIMEOUT_MS = 30000;
export const MAX_RETRIES = 3;
export const RETRY_DELAY_MS = 2000;

/** A key is considered usable when it exists and is long enough to be real. */
export function isKeyConfigured(apiKey) {
  return Boolean(apiKey && String(apiKey).trim().length > 5);
}

/** Builds the Google Generative Language request payload. */
export function buildGeminiRequestBody({ prompt, systemInstruction, generationConfig }) {
  const requestPayload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json',
      ...generationConfig,
    },
  };

  if (systemInstruction) {
    requestPayload.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  return requestPayload;
}

/** Extracts candidate text from a Google response body, excluding thought parts. */
export function extractCandidateText(geminiData) {
  const parts = geminiData?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) return '';
  const textParts = parts.filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text);
  if (textParts.length > 0) return textParts.join('');
  return parts.find((p) => typeof p.text === 'string')?.text || '';
}

function fallbackResult(error, message) {
  return {
    status: 200,
    payload: { success: false, error, message, isFallback: true },
  };
}

/**
 * Pure request handler. Returns a normalised `{ status, payload }` result so it
 * can be reused from an HTTP middleware, a serverless function, or a test.
 *
 * Every response uses HTTP 200 with the legacy `{success, ...}` envelope so the
 * browser client keeps its existing fallback behaviour.
 */
export async function handleGeminiApiRequest({
  method,
  url,
  body,
  apiKey,
  defaultModel,
  fetchImpl = globalThis.fetch,
}) {
  const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY;
  const effectiveDefaultModel = defaultModel || process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const path = String(url || '').split('?')[0];

  if (method === 'GET' && path === '/api/gemini/status') {
    return { status: 200, payload: { available: isKeyConfigured(effectiveApiKey) } };
  }

  if (method !== 'POST' || !path.startsWith('/api/gemini/generate')) {
    return null;
  }

  if (!isKeyConfigured(effectiveApiKey)) {
    return fallbackResult('NO_API_KEY', 'Gemini API key is not configured on the server');
  }

  const rawBody = typeof body === 'string' || body == null ? body || '{}' : JSON.stringify(body);

  if (rawBody.length > MAX_BODY_BYTES) {
    return fallbackResult('PAYLOAD_TOO_LARGE', 'Request payload exceeded the allowed size');
  }

  let parsedBody;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return fallbackResult('INVALID_JSON', 'Request body must be valid JSON');
  }

  const prompt = typeof parsedBody.prompt === 'string' ? parsedBody.prompt : '';
  const systemInstruction =
    typeof parsedBody.systemInstruction === 'string' ? parsedBody.systemInstruction : '';
  const generationConfig =
    parsedBody.generationConfig && typeof parsedBody.generationConfig === 'object'
      ? parsedBody.generationConfig
      : undefined;
  let model =
    effectiveDefaultModel ||
    (typeof parsedBody.model === 'string' && parsedBody.model ? parsedBody.model : DEFAULT_MODEL);

  if (!prompt.trim() || prompt.length > MAX_PROMPT_LENGTH) {
    return fallbackResult('INVALID_REQUEST', 'A non-empty prompt within the length limit is required');
  }

  const requestBody = JSON.stringify(buildGeminiRequestBody({ prompt, systemInstruction, generationConfig }));

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    try {
      const geminiRes = await fetchImpl(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': effectiveApiKey },
        body: requestBody,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      // If requested model is not found (404), try alternative supported models in order
      if (geminiRes.status === 404) {
        const fallbacks = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-flash-latest'];
        const nextModel = fallbacks.find((m) => m !== model);
        if (nextModel && attempt < MAX_RETRIES) {
          console.warn(`[Gemini Proxy] Model "${model}" not found (404). Trying ${nextModel}`);
          model = nextModel;
          continue;
        }
      }

      // If quota exceeded (429), return explicit quota error so client can notify user
      if (geminiRes.status === 429) {
        console.warn('[Gemini Proxy] 429 Quota Exceeded on Gemini API key');
        return fallbackResult(
          'QUOTA_EXCEEDED',
          'Gemini free-tier quota exceeded for this key. Please use a fresh key from Google AI Studio.'
        );
      }

      // Retry on 503 (free-tier overload)
      if (geminiRes.status === 503 && attempt < MAX_RETRIES) {
        console.warn(`[Gemini Proxy] 503 overloaded, retry ${attempt + 1}/${MAX_RETRIES}`);
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (attempt + 1)));
        continue;
      }

      if (!geminiRes.ok) {
        console.warn('[Gemini Proxy] upstream returned status', geminiRes.status);
        return fallbackResult(`API_ERROR_${geminiRes.status}`, 'Gemini API responded with an error');
      }

      const geminiData = await geminiRes.json();
      return {
        status: 200,
        payload: { success: true, text: extractCandidateText(geminiData), isFallback: false },
      };
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        console.warn(`[Gemini Proxy] attempt ${attempt + 1} failed, retrying:`, err?.message);
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (attempt + 1)));
        continue;
      }
      console.error('[Gemini Proxy Error]', err?.message || err);
      return fallbackResult('INTERNAL_ERROR', 'Error communicating with the Gemini service');
    }
  }
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('payload too large'));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/**
 * Connect-style middleware adapter (Vite dev server and `vite preview`).
 * Includes a lightweight in-memory rate limit for local safety.
 */
export function createGeminiMiddleware({ getApiKey, getModel, requestsPerMinute = 60 } = {}) {
  const hits = new Map();

  function isRateLimited(ip) {
    const now = Date.now();
    const windowStart = now - 60000;
    const entries = (hits.get(ip) || []).filter((t) => t > windowStart);
    entries.push(now);
    hits.set(ip, entries);
    return entries.length > requestsPerMinute;
  }

  return async function geminiMiddleware(req, res, next) {
    const url = req.url || '';
    if (!url.startsWith('/api/gemini')) {
      return next();
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');

    const ip = req.socket?.remoteAddress || 'local';
    if (isRateLimited(ip)) {
      res.statusCode = 200;
      return res.end(
        JSON.stringify({
          success: false,
          error: 'RATE_LIMITED',
          message: 'Too many AI requests, please slow down',
          isFallback: true,
        })
      );
    }

    let body = null;
    if (req.method === 'POST') {
      try {
        body = await readRawBody(req);
      } catch {
        res.statusCode = 200;
        return res.end(
          JSON.stringify({
            success: false,
            error: 'PAYLOAD_TOO_LARGE',
            message: 'Request payload exceeded the allowed size',
            isFallback: true,
          })
        );
      }
    }

    const headerKey = req.headers['x-gemini-key'] || '';
    const serverKey = typeof getApiKey === 'function' ? getApiKey() : getApiKey;
    const effectiveKey = headerKey || serverKey;

    const resolvedModel = typeof getModel === 'function' ? getModel() : getModel;
    const result = await handleGeminiApiRequest({
      method: req.method,
      url,
      body,
      apiKey: effectiveKey,
      defaultModel: resolvedModel || undefined,
    });

    if (!result) {
      return next();
    }

    res.statusCode = result.status;
    return res.end(JSON.stringify(result.payload));
  };
}
