# Osizweni Church App

The app is a static React SPA built with Vite and React Router. Supabase provides
authentication, application data and file storage; see
[supabase/README.md](./supabase/README.md) for database configuration and
migrations.

## Run locally

```bash
npm ci
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (or
`VITE_SUPABASE_PUBLISHABLE_KEY`) before building. For native builds, set
`VITE_SUPABASE_AUTH_REDIRECT_URL` to the app's registered deep-link callback
base URL and allow that URL in Supabase Auth. The default web callback uses the
app's origin and HashRouter route.

## Build

```bash
npm run lint
npm run build
```

The build emits a standalone static site in `dist/`; `dist/index.html` is the
entry point. `base: "./"` and HashRouter keep asset and route URLs suitable for
static hosting and Android WebViews. The generated `dist/` directory can be
copied into a Capacitor web asset directory.


## App structure

- `src/App.jsx` defines the React Router routes; `src/main.jsx` mounts the app.
- Browser Supabase access uses the caller's session and relies on database RLS.
- The Supabase browser client and entity/storage helpers are in `src/lib/`.
- Book chapter import and sync instructions are documented in
  [supabase/README.md](./supabase/README.md).
