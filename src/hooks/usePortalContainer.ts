import { useSyncExternalStore } from "react";

import { getPortalContainer, subscribeToModalStack } from "@/utils/modalStack";

/** Where floating UI should portal to: the topmost open modal, else <body>. */
export const usePortalContainer = (): HTMLElement =>
  useSyncExternalStore(
    subscribeToModalStack,
    getPortalContainer,
    // With no browser (a page rendered at build time) there is no element,
    // and nothing to put in one either: floating UI is closed until someone
    // opens it. The app starts from this on such a page and gets the real
    // container at once.
    () => null as unknown as HTMLElement,
  );
