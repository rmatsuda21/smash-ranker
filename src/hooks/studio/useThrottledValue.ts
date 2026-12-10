import { useEffect, useRef, useState } from "react";

/** `value`, handed on at most once every `ms`; the last one always arrives. */
export const useThrottledValue = <T>(value: T, ms: number): T => {
  const [shown, setShown] = useState(value);
  const lastRef = useRef(0);

  useEffect(() => {
    const wait = Math.max(0, lastRef.current + ms - Date.now());
    const timer = setTimeout(() => {
      lastRef.current = Date.now();
      setShown(value);
    }, wait);
    return () => clearTimeout(timer);
  }, [value, ms]);

  return shown;
};
