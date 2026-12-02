import { useCallback, useRef, useState } from 'react';

/** Runs one submission at a time; repeat presses are ignored until it finishes. */
export function useSubmit(): [boolean, (task: () => Promise<void>) => Promise<void>] {
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  const submit = useCallback(async (task: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    try {
      await task();
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }, []);

  return [submitting, submit];
}
