import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/client';

interface Result<Data> {
  /** Stays available while new data loads, so the page does not jump. */
  data?: Data;
  error?: string;
  isLoading: boolean;
  reload: () => void;
}

/** Runs `load` and tracks its state. Wrap `load` in useCallback: a new function loads again. */
export const useRequest = <Data>(load: () => Promise<Data>): Result<Data> => {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    load: () => Promise<Data>;
    attempt: number;
    data?: Data;
    error?: string;
  }>();

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((data) => {
        if (isCurrent) setResult({ load, attempt, data });
      })
      .catch((error: unknown) => {
        if (isCurrent) setResult({ load, attempt, error: getErrorMessage(error) });
      });
    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  const isLoading = result?.load !== load || result.attempt !== attempt;
  return { data: result?.data, error: isLoading ? undefined : result.error, isLoading, reload };
};
