import { readFileSync } from "node:fs";
import base44 from "@base44/vite-plugin";
import { cloudflare } from "@cloudflare/vite-plugin";
import netlify from "@netlify/vite-plugin-tanstack-start";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Every runtime dependency is bundled at startup, for the browser and the SSR worker: one first imported
// mid-session makes Vite re-bundle, and a page rendered meanwhile on the server loads a second React.
// Not listed: React itself, the TanStack Start/Router framework (its plugin bundles it) and build-time plugins.
const NOT_PREBUNDLED = new Set(["react", "react-dom", "@base44/vite-plugin", "@tanstack/react-start", "@tanstack/react-router", "@tanstack/react-router-ssr-query", "tailwindcss-animate"]);
const { dependencies } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const PREBUNDLE = Object.keys(dependencies).filter((name) => !NOT_PREBUNDLED.has(name));

// Netlify sets NETLIFY=true in its build environment. There the SSR entry becomes a Netlify Function instead of
// a Cloudflare Worker, so the Cloudflare plugin is left out. Everywhere else (local dev, Base44) nothing changes.
const onNetlify = process.env.NETLIFY === "true";

// The platform's error reporter imports the Worker-only `cloudflare:workers` module. Off Cloudflare it is given
// an empty stand-in, so the same source builds and runs on a host that has no Worker bindings.
const cloudflareWorkersStandIn = {
  name: "cloudflare-workers-stand-in",
  resolveId: (id) => (id === "cloudflare:workers" ? "\0cloudflare:workers" : null),
  load: (id) =>
    id === "\0cloudflare:workers"
      ? "export const env = (typeof process !== 'undefined' && process.env) || {};\nexport const waitUntil = (promise) => { Promise.resolve(promise).catch(() => {}); };\n"
      : null,
};

export default defineConfig({
  optimizeDeps: { include: PREBUNDLE },
  environments: {
    ssr: {
      optimizeDeps: { include: PREBUNDLE },
      // Source maps for the Worker only, never served: they let Base44 point an error's stack at the app's own
      // files. Without the sources, so the app's code isn't copied into them. The browser build gets none.
      build: { sourcemap: true, rolldownOptions: { output: { sourcemapExcludeSources: true } } },
    },
  },
  plugins: [
    base44({
      hmrNotifier: false,
      navigationNotifier: false,
      analyticsTracker: false,
      visualEditAgent: false,
    }),
    // No inspector: a restarted dev server would race the old one for port 9229 and crash.
    onNetlify ? cloudflareWorkersStandIn : cloudflare({ viteEnvironment: { name: "ssr" }, inspectorPort: false }),
    tanstackStart({ srcDirectory: "src" }),
    react(),
    ...(onNetlify ? [netlify()] : []),
  ],
});
