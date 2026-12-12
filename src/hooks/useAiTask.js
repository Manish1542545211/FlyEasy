import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Drives async AI generation with explicit status states, cancellation, and
 * unmount safety.
 *
 * status: 'idle' | 'loading' | 'success' | 'fallback' | 'error'
 */
export function useAiTask(taskFn) {
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const abortRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const run = useCallback(
    async (...args) => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setStatus('loading');

      try {
        const response = await taskFn(...args, { signal: controller.signal });
        if (!mountedRef.current || controller.signal.aborted) return null;
        setResult(response);
        setStatus(response?.isFallback ? 'fallback' : 'success');
        return response;
      } catch {
        if (!mountedRef.current || controller.signal.aborted) return null;
        setStatus('error');
        return null;
      }
    },
    [taskFn]
  );

  const reset = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
    setStatus('idle');
    setResult(null);
  }, []);

  /** Allows a page to seed/override the result (e.g. from a cached itinerary). */
  const applyResult = useCallback((response) => {
    setResult(response);
    setStatus(response?.isFallback ? 'fallback' : 'success');
  }, []);

  return {
    status,
    data: result?.data ?? null,
    isFallback: Boolean(result?.isFallback),
    isLoading: status === 'loading',
    isError: status === 'error',
    run,
    reset,
    applyResult,
  };
}

export default useAiTask;
