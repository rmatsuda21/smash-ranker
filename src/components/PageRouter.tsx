import { lazy, Suspense } from "react";
import { Route, Switch, useLocation } from "wouter";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { FlagGate } from "@/components/shared/FlagGate/FlagGate";
import { LoginGate } from "@/components/shared/LoginGate/LoginGate";
import { Home } from "@/pages/home";
import { NotFoundPage } from "@/pages/notFound";

const RankerPage = lazy(() =>
  import("@/pages/ranker").then((m) => ({ default: m.RankerPage })),
);
const TierPage = lazy(() => import("@/pages/tier"));
const PredictPage = lazy(() => import("@/pages/predict"));
const ResultsPage = lazy(() => import("@/pages/results"));
const ThumbnailPage = lazy(() => import("@/pages/thumbnail"));
const StudioPage = lazy(() => import("@/pages/studio"));
const RecapPage = lazy(() => import("@/pages/recap"));
const TosPage = lazy(() => import("@/pages/tos"));
const MePage = lazy(() => import("@/pages/me"));
const TournamentPage = lazy(() => import("@/pages/tournament"));
const OAuthCallbackPage = lazy(() => import("@/pages/oauthCallback"));

export const PageRouter = () => {
  const [location] = useLocation();

  // A page that fails to render or load is contained here, under the header,
  // and cleared when the user navigates somewhere else. The tools and
  // the tournament page sit behind `LoginGate`; the profile and the recap ask
  // for a login themselves. Pages behind a feature flag sit behind
  // `FlagGate`, the only place that waits for the flags.
  return (
    <ErrorBoundary variant="page" resetKey={location}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/ranker">
          <LoginGate>
            <Suspense>
              <RankerPage />
            </Suspense>
          </LoginGate>
        </Route>
        <Route path="/tier">
          <LoginGate>
            <Suspense>
              <TierPage />
            </Suspense>
          </LoginGate>
        </Route>
        <Route path="/predict">
          <LoginGate>
            <Suspense>
              <PredictPage />
            </Suspense>
          </LoginGate>
        </Route>
        <Route path="/results">
          <FlagGate flag="results-enabled">
            <LoginGate>
              <Suspense>
                <ResultsPage />
              </Suspense>
            </LoginGate>
          </FlagGate>
        </Route>
        <Route path="/thumbnail">
          <FlagGate flag="thumbnail-enabled">
            <LoginGate>
              <Suspense>
                <ThumbnailPage />
              </Suspense>
            </LoginGate>
          </FlagGate>
        </Route>
        <Route path="/studio">
          <FlagGate flag="studio-enabled">
            <LoginGate>
              <Suspense>
                <StudioPage />
              </Suspense>
            </LoginGate>
          </FlagGate>
        </Route>
        <Route path="/recap">
          <FlagGate flag="recap-enabled">
            <Suspense>
              <RecapPage />
            </Suspense>
          </FlagGate>
        </Route>
        <Route path="/me">
          <Suspense>
            <MePage />
          </Suspense>
        </Route>
        <Route path="/tournament/:id">
          {(params) => (
            <LoginGate page="tournament">
              <Suspense>
                <TournamentPage id={params.id} />
              </Suspense>
            </LoginGate>
          )}
        </Route>
        <Route path="/oauth/callback">
          <Suspense>
            <OAuthCallbackPage />
          </Suspense>
        </Route>
        <Route path="/tos">
          <Suspense>
            <TosPage />
          </Suspense>
        </Route>
        {/* Anything else, including a tool that is switched off. */}
        <Route component={NotFoundPage} />
      </Switch>
    </ErrorBoundary>
  );
};
