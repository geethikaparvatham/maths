import { useCallback, useEffect, useState } from "react";
import { getBackendHealth } from "../services/api.js";

/**
 * Custom hook that checks the backend /api/health endpoint on mount
 * and exposes a manual refresh trigger.
 */
export function useBackendHealth() {
  const [status, setStatus] = useState("loading");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const refresh = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    setError(null);

    getBackendHealth(controller.signal)
      .then((payload) => {
        setData(payload);
        setStatus("online");
      })
      .catch((err) => {
        if (err.name === "AbortError") {
          return;
        }
        setData(null);
        setError(err.message || "Unable to reach the backend API.");
        setStatus("offline");
      });

    return () => controller.abort();
  }, [attempt]);

  return { status, data, error, refresh };
}
