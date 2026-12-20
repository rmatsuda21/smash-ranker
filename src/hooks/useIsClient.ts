import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False where there is no browser (a page rendered to HTML at build time)
// and while the app takes that HTML over, true from then on, and true from
// the start everywhere else. For the few things that cannot be the same in
// the HTML and in the browser (a time counted from now): render the fixed
// version while this is false.
export const useIsClient = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
