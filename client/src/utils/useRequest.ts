import { useEffect, useState } from 'react';
import { getErrorMessage } from '../api/client';

interface Result<Data> {
  data?: Data;
  error?: string;
  isLoading: boolean;
}

/** Runs `load` and tracks its state. Wrap `load` in useCallback: a new function reloads. */
export const useRequest = <Data>(load: () => Promise<Data>): Result<Data> => {
  const [result, setResult] = useState<{ load: unknown; data?: Data; error?: string }>();

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((data) => {
        if (isCurrent) setResult({ load, data });
      })
      .catch((error: unknown) => {
        if (isCurrent) setResult({ load, error: getErrorMessage(error) });
      });
    return () => {
      isCurrent = false;
    };
  }, [load]);

  if (result?.load !== load) return { isLoading: true };
  return { data: result.data, error: result.error, isLoading: false };
};
