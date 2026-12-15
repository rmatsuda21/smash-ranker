import { isLoginAvailable } from "@/utils/auth/oauth";

// Whether the home page shows its login button. It is hidden where nobody
// can log in, except in a dev build (a plain `bun dev` is where the page is
// worked on): the button shows there and does nothing.
export const canShowLogin = () => isLoginAvailable() || import.meta.env.DEV;
