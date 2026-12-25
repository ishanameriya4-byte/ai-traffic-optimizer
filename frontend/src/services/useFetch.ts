import { useEffect, useState } from 'react';

/** Loads data once when the page opens. */
export function useFetch<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    load().then(setData).catch((e: Error) => setError(e.message));
  }, []);
  return { data, error };
}
