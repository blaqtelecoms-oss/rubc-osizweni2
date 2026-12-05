// Stand-in for the `cloudflare:workers` module on Netlify, where the server runs as a Netlify Function rather
// than a Cloudflare Worker. vite.config.js aliases `cloudflare:workers` to this file only for Netlify builds.
// It provides the two exports the platform-managed error capture uses: the server's environment variables and
// `waitUntil` for work that can finish after the response is sent.

export const env = typeof process !== "undefined" && process.env ? process.env : {};

export function waitUntil(promise) {
  const context = globalThis.Netlify?.context;
  if (typeof context?.waitUntil === "function") {
    context.waitUntil(promise);
    return;
  }
  Promise.resolve(promise).catch(() => {});
}
