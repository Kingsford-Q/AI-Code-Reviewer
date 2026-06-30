import { useCallback, useState } from "react";

// Wraps an async action with shared submitting/error state so callers don't
// duplicate the same try/catch/finally bookkeeping for every form handler.
export function useAsyncSubmit(action) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(
    async (...args) => {
      setSubmitting(true);
      setError(null);
      try {
        return await action(...args);
      } catch (err) {
        setError(err.message);
        return undefined;
      } finally {
        setSubmitting(false);
      }
    },
    [action]
  );

  return { run, submitting, error };
}
