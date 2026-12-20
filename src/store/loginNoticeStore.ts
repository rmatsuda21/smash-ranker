import { create } from "zustand";

import type { InAppBrowser } from "@/utils/inAppBrowser";

type LoginNotice = {
  browser: InAppBrowser;
  // Where the login that was asked for comes back to.
  returnTo?: string;
};

interface LoginNoticeState {
  /** The login held back for the notice, while it is open. */
  notice: LoginNotice | null;
  show: (notice: LoginNotice) => void;
  close: () => void;
}

/** The notice a login gets in an app's built-in browser
 *  (`LoginBrowserNotice`): opened by `useStartLogin`, from any login
 *  button. Not persisted. */
export const useLoginNoticeStore = create<LoginNoticeState>()((set) => ({
  notice: null,
  show: (notice) => set({ notice }),
  close: () => set({ notice: null }),
}));
