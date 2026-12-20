import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";

import App from "@/App";
import { loadCatalog } from "@/i18n";
import { pathLocale } from "@/utils/locale/localePath";

// Renders a page to HTML when the site is built (`scripts/prerender.ts`):
// what someone who has never visited and is not logged in sees at `path`.
// The tree is the one `main.tsx` mounts, so the app can take the HTML over
// in place when it starts.
export const render = async (path: string): Promise<string> => {
  await loadCatalog(pathLocale(path));
  // React's API for HTML made ahead of time: unlike `renderToString` it
  // waits for anything that suspends, so the HTML is the finished page.
  //
  // An error under a Suspense boundary does not reject: React leaves the
  // boundary's fallback in the HTML for the browser to try again. Here that
  // is a page with a part missing, so any error is a failure.
  const errors: unknown[] = [];
  const { prelude } = await prerender(
    <StrictMode>
      <I18nProvider i18n={i18n}>
        <App ssrPath={path} />
      </I18nProvider>
    </StrictMode>,
    { onError: (error) => void errors.push(error) },
  );
  if (errors.length > 0) throw errors[0];
  return new Response(prelude).text();
};
