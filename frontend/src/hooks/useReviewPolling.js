import { useEffect, useRef, useState } from "react";
import { getReview } from "../services/api";

const POLL_INTERVAL_MS = 2000;
const IN_PROGRESS_STATUSES = new Set(["cloning", "extracting", "processing"]);

export function isReviewInProgress(status) {
  return IN_PROGRESS_STATUSES.has(status);
}

// Polls GET /api/review/:id while the analysis is still running and stops once
// it reaches a terminal status. Aborts the in-flight request on unmount or id
// change so a slow response can't land after the component has moved on.
export function useReviewPolling(id) {
  const [review, setReview] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setReview(null);
    setError(null);

    let cancelled = false;
    let timeoutId;
    const controller = new AbortController();

    async function poll() {
      try {
        const data = await getReview(id, { signal: controller.signal });
        if (cancelled) return;
        setReview(data);
        if (isReviewInProgress(data.status)) {
          timeoutId = setTimeout(poll, POLL_INTERVAL_MS);
        }
      } catch (err) {
        if (!cancelled && err.name !== "AbortError") {
          setError(err.message);
        }
      }
    }

    poll();

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [id]);

  return { review, error };
}
