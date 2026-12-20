import fs from "fs";
import path from "path";
import { createLogger, defineConfig } from "vite";

import react from "@vitejs/plugin-react-swc";
import { analyzer } from "vite-bundle-analyzer";
import { lingui } from "@lingui/vite-plugin";
import { sentryVitePlugin } from "@sentry/vite-plugin";

import { challongeDevProxy } from "./vite-plugins/challongeDevProxy";
import { tonamelDevProxy } from "./vite-plugins/tonamelDevProxy";
import { tonamelImageProxy } from "./vite-plugins/tonamelImageProxy";
import { predictionImageDevProxy } from "./vite-plugins/predictionImageDevProxy";
import { resultsImageDevProxy } from "./vite-plugins/resultsImageDevProxy";
import { authDevProxy } from "./vite-plugins/authDevProxy";

// Silence Vite's "Failed to load source map for ..." warnings for packages
// that ship JS with `//# sourceMappingURL=` comments but don't publish the
// .map files to npm. This noise is harmless but obscures real warnings.
const SOURCE_MAP_NOISE_PACKAGES = ["js-xxhash"];

const customLogger = createLogger();
const originalWarn = customLogger.warn.bind(customLogger);
customLogger.warn = (msg, options) => {
  if (
    msg.includes("Failed to load source map for") &&
    SOURCE_MAP_NOISE_PACKAGES.some((pkg) => msg.includes(`/${pkg}/`))
  ) {
    return;
  }
  originalWarn(msg, options);
};

// zustand's devtools middleware reads `import.meta.env` as a whole object
// (`import.meta.env ? import.meta.env.MODE : void 0`). Vite answers that by
// writing every VITE_ variable of the build into the bundle, used or not:
// Vercel's git details and any variable left over in the project settings.
// Reading the one field keeps the bundle to the variables the code names.
const ZUSTAND_ENV_READ = "import.meta.env ? import.meta.env.MODE : void 0";
const zustandEnvRead = () => ({
  name: "zustand-env-read",
  enforce: "pre" as const,
  transform(code: string, id: string) {
    if (!id.includes("/zustand/") || !code.includes(ZUSTAND_ENV_READ)) return;
    return {
      code: code.replaceAll(ZUSTAND_ENV_READ, "import.meta.env.MODE"),
      map: null,
    };
  },
});

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => {
  // The second build, of the app as a module that renders pages to HTML
  // (`scripts/prerender.ts`), uploads and analyzes nothing.
  const shouldAnalyze = process.env.ANALYZE === "true" && !isSsrBuild;
  // Source-map upload only runs when SENTRY_AUTH_TOKEN is present (CI/Vercel
  // build). Without the token the build still succeeds — local builds skip it.
  const shouldUploadSentry =
    Boolean(process.env.SENTRY_AUTH_TOKEN) && !isSsrBuild;
  // `bun run dev:https` serves the dev site at
  // https://local.smash-ranker.app:5173, the address for testing start.gg
  // login locally: start.gg does not accept `localhost` in a redirect URI.
  // Browsers force https on every `.app` domain and refuse to click through
  // a certificate warning there, so the certificate has to be one this
  // machine trusts. Make it with mkcert (see .env.example).
  const useHttps = process.env.DEV_HTTPS === "true";
  const devHost = "local.smash-ranker.app";
  const certFile = path.resolve(__dirname, ".certs/dev.pem");
  const keyFile = path.resolve(__dirname, ".certs/dev-key.pem");
  if (useHttps && !(fs.existsSync(certFile) && fs.existsSync(keyFile))) {
    throw new Error(
      "dev:https needs .certs/dev.pem and .certs/dev-key.pem. Create them with:\n" +
        `  mkcert -install && mkdir -p .certs && mkcert -cert-file .certs/dev.pem -key-file .certs/dev-key.pem ${devHost} localhost`,
    );
  }

  return {
    customLogger,
    server: {
      allowedHosts: [devHost],
      ...(useHttps
        ? {
            https: {
              cert: fs.readFileSync(certFile),
              key: fs.readFileSync(keyFile),
            },
          }
        : {}),
    },
    define: {
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
    build: {
      // "hidden" emits source maps but strips the //# sourceMappingURL comment
      // so they aren't served to end users — Sentry still uploads & uses them.
      sourcemap: shouldUploadSentry ? ("hidden" as const) : false,
    },
    plugins: [
      react({
        plugins: [["@lingui/swc-plugin", {}]],
      }),
      lingui(),
      zustandEnvRead(),
      challongeDevProxy(),
      tonamelDevProxy(),
      tonamelImageProxy(),
      predictionImageDevProxy(),
      resultsImageDevProxy(),
      authDevProxy(),
      shouldUploadSentry &&
        sentryVitePlugin({
          org: process.env.SENTRY_ORG,
          project: process.env.SENTRY_PROJECT,
          authToken: process.env.SENTRY_AUTH_TOKEN,
          telemetry: false,
          release: {
            name: process.env.VERCEL_GIT_COMMIT_SHA,
          },
          sourcemaps: {
            // Delete .map files after upload so they aren't served from the
            // Vercel build output (defense-in-depth on top of `sourcemap:
            // "hidden"`, which already strips the //# sourceMappingURL=).
            filesToDeleteAfterUpload: ["./dist/**/*.map"],
          },
        }),
      shouldAnalyze && analyzer(),
    ].filter(Boolean),
    optimizeDeps: {
      force: true,
      // These packages are only used by Vercel serverless functions in api/
      // and are never imported by the client. Vite would otherwise try to
      // pre-bundle them and fail on Vercel-build-time-only virtual modules
      // like `@vercel/flags-definitions`, or on native `.node` binaries
      // (resvg-js) that esbuild can't load. The image dev proxies pull these
      // in via dynamic `import("../api/...")` calls and the optimizer follows
      // that edge.
      exclude: [
        "@vercel/flags-core",
        "flags",
        "@vercel/node",
        "@vercel/functions",
        "@resvg/resvg-js",
        "satori",
        "@sentry/node",
      ],
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        "@assets": path.resolve(__dirname, "./src/assets"),
        "@components": path.resolve(__dirname, "./src/components"),
        // Vercel injects this virtual module at build time. Locally / in CI
        // it doesn't exist, so map it to a no-op stub that returns undefined.
        "@vercel/flags-definitions": path.resolve(
          __dirname,
          "./vite-plugins/flagsDefinitionsStub.js",
        ),
      },
    },
  };
});
