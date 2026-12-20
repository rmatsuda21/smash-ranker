import { useAuthStore } from "@/store/authStore";

// Whether the app can take over the HTML in `root` as it is (hydrate it),
// instead of rendering from nothing.
//
// The pages rendered at build time (`scripts/prerender.ts`) show what
// someone who is not logged in sees, in the language of their address. The
// HTML is taken over only for that visitor: someone logged in gets another
// page (their own board, the tool behind the gate), and an address that
// moved to another language as the app started is in another language than
// its HTML.
export const canTakeOver = (
  root: HTMLElement,
  locale: string,
  pageLanguage: string,
): boolean =>
  root.hasChildNodes() &&
  pageLanguage === locale &&
  !useAuthStore.getState().user;
