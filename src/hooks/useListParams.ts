import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

/** List state kept in the URL, so filtered views can be bookmarked and survive reload. */
export function useListParams() {
  const [params, setParams] = useSearchParams();

  const set = useCallback(
    (changes: Record<string, string | undefined>) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          // Any change other than turning the page goes back to page 1.
          if (!('page' in changes)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const page = Math.max(1, Number(params.get('page')) || 1);
  return { page, get: (key: string) => params.get(key) ?? undefined, set };
}
