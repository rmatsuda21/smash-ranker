import { SpeedInsights } from "@vercel/speed-insights/react";
import { Router } from "wouter";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Layout } from "@/components/Layout/Layout";
import { PageRouter } from "@/components/PageRouter";
import { FeatureFlagsProvider } from "@/components/FeatureFlagsProvider";
import { ToastProvider } from "@/components/Toast";
import { useLocaleBase } from "@/hooks/useLocaleBase";
import { renewSessionIfNeeded } from "@/utils/auth/session";

// Keep a start.gg login alive between visits.
renewSessionIfNeeded();

function App() {
  // `/ja/...` is the same app in Japanese: the router is based at the
  // address's language, so routes and links are written without one.
  const base = useLocaleBase();

  return (
    <ErrorBoundary>
      <ToastProvider>
        <FeatureFlagsProvider>
          <Router base={base}>
            <Layout>
              <PageRouter />
            </Layout>
          </Router>
        </FeatureFlagsProvider>
      </ToastProvider>
      <SpeedInsights />
    </ErrorBoundary>
  );
}

export default App;
