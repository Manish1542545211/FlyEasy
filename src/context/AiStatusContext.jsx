import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { checkGeminiStatus } from '../services/geminiService.js';

// Reports whether live Gemini AI is reachable. Fetched once at startup and
// shared so any page can label AI output as live or offline/curated.

const AiStatusContext = createContext({ available: false, loading: true, refresh: () => {} });

export function AiStatusProvider({ children }) {
  const [available, setAvailable] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const status = await checkGeminiStatus();
      setAvailable(Boolean(status?.available));
    } catch {
      setAvailable(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    checkGeminiStatus()
      .then((status) => {
        if (!cancelled) setAvailable(Boolean(status?.available));
      })
      .catch(() => {
        if (!cancelled) setAvailable(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({ available, loading, refresh }),
    [available, loading, refresh]
  );

  return <AiStatusContext.Provider value={value}>{children}</AiStatusContext.Provider>;
}

export function useAiStatus() {
  return useContext(AiStatusContext);
}

export default AiStatusContext;
