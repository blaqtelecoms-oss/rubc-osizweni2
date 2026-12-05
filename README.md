# Osizweni Church App

The app is built with TanStack Start, React 19 and JavaScript. Supabase provides
authentication, application data and file storage; see [supabase/README.md](./supabase/README.md)
for environment variables, migrations and function deployment.

The app uses the Cloudflare Vite plugin for its Worker build. The Base44 Vite
plugin, managed server entry/error reporting and document scripts remain only
for the existing platform build and hosting integration; app authentication
and data access run through Supabase.

## Run locally

```bash
npm ci
npm run dev
```

Configure the Supabase environment variables described in
[supabase/README.md](./supabase/README.md) before testing authenticated
features.

## Build

```bash
npm run lint
npm run build
```

The build emits the client assets and Cloudflare Worker. There is no
`index.html`: the document is rendered from `src/routes/__root.jsx`.

## Deploy to Netlify

`netlify.toml` is committed, so a Netlify site pointed at this repository builds
with `npm run build`, publishes `dist/client` and deploys the TanStack Start SSR
entry as a Netlify Function.

Netlify sets `NETLIFY=true` during the build, and `vite.config.js` uses it to
swap the Cloudflare plugin for `@netlify/vite-plugin-tanstack-start`. Local dev
and the Base44 platform build are unchanged.

Set these environment variables in the Netlify site (Project configuration →
Environment variables) before the first deploy:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`)
- `SUPABASE_SERVICE_ROLE_KEY` — server only, never exposed to the browser

The `VITE_*` values are inlined at build time, so a change there needs a new
deploy. Also add the Netlify site URL to the Supabase Auth redirect allow list.


## App structure

- Pages are file-based routes in `src/routes/`.
- Server functions are in `src/lib/server-fns.js`; caller authentication and
  request-scoped Supabase clients are provided by `src/lib/auth-middleware.js`.
- The Supabase browser client and data facade are in `src/lib/supabase.js` and
  `src/api/base44Client.js`. The latter path is retained for the platform
  builder, but its data and storage operations use Supabase.
- Book chapter import and sync instructions are documented in
  [supabase/README.md](./supabase/README.md).
