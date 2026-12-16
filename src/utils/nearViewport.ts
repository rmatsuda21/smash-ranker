type Watcher = {
  observer: IntersectionObserver;
  callbacks: Map<Element, () => void>;
};

// One observer for everything watched inside the same scrolling box: a list
// can have thousands of rows, and an observer each is slow to set up.
const watchers = new WeakMap<Element, Watcher>();

// What is this close to the visible part of the box counts as near.
const MARGIN = "200px 0px";

const createWatcher = (root: Element): Watcher => {
  const callbacks: Watcher["callbacks"] = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        const callback = callbacks.get(target);
        callbacks.delete(target);
        observer.unobserve(target);
        callback?.();
      });
    },
    { root, rootMargin: MARGIN },
  );
  return { observer, callbacks };
};

/** Calls back once, when `element` is near the visible part of `root`.
 *  Returns a function that stops waiting. */
export const onceNearViewport = (
  element: Element,
  root: Element,
  callback: () => void,
): (() => void) => {
  const watcher = watchers.get(root) ?? createWatcher(root);
  watchers.set(root, watcher);
  watcher.callbacks.set(element, callback);
  watcher.observer.observe(element);

  return () => {
    watcher.callbacks.delete(element);
    watcher.observer.unobserve(element);
  };
};
