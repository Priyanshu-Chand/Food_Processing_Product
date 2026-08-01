import { useEffect, useState } from 'react';

function resolveInitialValue(initialValue) {
  return typeof initialValue === 'function' ? initialValue() : initialValue;
}

export default function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    if (typeof window === 'undefined') {
      return resolveInitialValue(initialValue);
    }

    try {
      const storedValue = window.localStorage.getItem(key);
      if (!storedValue) return resolveInitialValue(initialValue);
      const parsedValue = JSON.parse(storedValue);
      const fallbackValue = resolveInitialValue(initialValue);
      return fallbackValue && typeof fallbackValue === 'object' && !Array.isArray(fallbackValue)
        && parsedValue && typeof parsedValue === 'object' && !Array.isArray(parsedValue)
        ? { ...fallbackValue, ...parsedValue }
        : parsedValue;
    } catch {
      return resolveInitialValue(initialValue);
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}
