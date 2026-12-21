import { useEffect, useState } from 'react';

// Returns `value` after it has stopped changing for `delayMs`, so typing in the
// search box does not send a request on every key press.
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
