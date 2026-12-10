import { useLayoutEffect, useState, type RefObject } from "react";

type Size = { width: number; height: number };

/** An element's content box, kept up to date; `null` until it is measured. */
export const useElementSize = (
  ref: RefObject<HTMLElement | null>,
): Size | null => {
  const [size, setSize] = useState<Size | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const read = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      setSize((prev) =>
        prev && prev.width === width && prev.height === height
          ? prev
          : { width, height },
      );
    };
    read();

    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return size;
};
