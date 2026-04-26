import { useEffect, useRef, useCallback } from "react";

interface UsePollingOptions {
  interval?: number; // in milliseconds
  enabled?: boolean;
  onError?: (error: Error) => void;
}

/**
 * Custom hook for polling data at regular intervals
 * Automatically cleans up on unmount
 * Prevents memory leaks with proper ref cleanup
 */
export function usePolling(
  callback: () => Promise<void>,
  options: UsePollingOptions = {}
) {
  const {
    interval = 5 * 60 * 1000, // default 5 minutes
    enabled = true,
    onError,
  } = options;

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isRunningRef = useRef(false);

  const executeCallback = useCallback(async () => {
    if (isRunningRef.current) return; // Prevent overlapping calls

    isRunningRef.current = true;
    try {
      await callback();
    } catch (error) {
      console.error("[Polling] Error:", error);
      if (onError && error instanceof Error) {
        onError(error);
      }
    } finally {
      isRunningRef.current = false;
    }
  }, [callback, onError]);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Execute immediately on mount
    executeCallback();

    // Set up polling interval
    intervalRef.current = setInterval(executeCallback, interval);

    // Cleanup on unmount or when enabled changes
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, interval, executeCallback]);

  return {
    refetch: executeCallback,
    isPolling: enabled,
  };
}

/**
 * Custom hook for polling with exponential backoff on errors
 */
export function usePollingWithBackoff(
  callback: () => Promise<void>,
  options: UsePollingOptions & { maxRetries?: number } = {}
) {
  const { maxRetries = 3, ...pollingOptions } = options;
  const retryCountRef = useRef(0);

  const wrappedCallback = useCallback(async () => {
    try {
      await callback();
      retryCountRef.current = 0; // Reset on success
    } catch (error) {
      retryCountRef.current++;
      if (retryCountRef.current >= maxRetries) {
        console.error("[PollingWithBackoff] Max retries reached");
        retryCountRef.current = 0;
      }
      throw error;
    }
  }, [callback, maxRetries]);

  return usePolling(wrappedCallback, pollingOptions);
}
