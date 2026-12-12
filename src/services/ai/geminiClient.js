// Low-level AI transport. Talks only to the same-origin proxy; the API key
// lives exclusively on the server (see server/geminiProxy.mjs).

export const AI_STATUS_ENDPOINT = '/api/gemini/status';
export const AI_GENERATE_ENDPOINT = '/api/gemini/generate';
export const AI_TIMEOUT_MS = 30000;

/**
 * Combines an optional external abort signal with a hard timeout.
 * Returns `{ signal, cleanup }`.
 */
function withTimeout(externalSignal, ms = AI_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('AI request timed out')), ms);
  const onAbort = () => controller.abort(externalSignal.reason);

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onAbort);
    }
  }

  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer);
      if (externalSignal) externalSignal.removeEventListener('abort', onAbort);
    },
  };
}

export function getStoredClientKey() {
  try {
    return localStorage.getItem('flyeasy_gemini_key') || '';
  } catch {
    return '';
  }
}

export function setStoredClientKey(key) {
  try {
    if (key && key.trim()) {
      localStorage.setItem('flyeasy_gemini_key', key.trim());
    } else {
      localStorage.removeItem('flyeasy_gemini_key');
    }
  } catch {}
}

/** Reports whether the server-side AI proxy has a usable key. Never throws. */
export async function getAiStatus() {
  try {
    const clientKey = getStoredClientKey();
    const headers = clientKey ? { 'x-gemini-key': clientKey } : {};
    const res = await fetch(AI_STATUS_ENDPOINT, { headers });
    if (!res.ok) return { available: false };
    const data = await res.json();
    return { available: Boolean(data?.available) };
  } catch {
    return { available: false };
  }
}

/**
 * Low-level request that returns full { success, text, error, message, isFallback } payload.
 */
export async function requestGeneratedResult({ prompt, systemInstruction, generationConfig, signal } = {}) {
  const { signal: requestSignal, cleanup } = withTimeout(signal);

  try {
    const payload = { prompt };
    if (systemInstruction) payload.systemInstruction = systemInstruction;
    if (generationConfig) payload.generationConfig = generationConfig;

    const clientKey = getStoredClientKey();
    const headers = { 'Content-Type': 'application/json' };
    if (clientKey) headers['x-gemini-key'] = clientKey;

    const res = await fetch(AI_GENERATE_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: requestSignal,
    });

    if (!res.ok) {
      return { success: false, error: `HTTP_${res.status}`, message: 'Proxy request failed' };
    }

    const data = await res.json();
    return data || { success: false, error: 'EMPTY_RESPONSE', message: 'No response from proxy' };
  } catch (err) {
    return { success: false, error: 'TRANSPORT_ERROR', message: err?.message || 'Transport error' };
  } finally {
    cleanup();
  }
}

/**
 * Requests generated text from the proxy.
 * Resolves to the text string, or `null` when the proxy reports failure.
 */
export async function requestGeneratedText({ prompt, systemInstruction, generationConfig, signal } = {}) {
  const result = await requestGeneratedResult({ prompt, systemInstruction, generationConfig, signal });
  if (result && result.success && typeof result.text === 'string' && result.text.trim()) {
    return result.text;
  }
  return null;
}
