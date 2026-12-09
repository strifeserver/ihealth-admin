# Admin module (React frontend)

A React 18 + Vite + React Router single-page app that lives in `Modules/Admin/react`. It has no backend of its own: it talks to the **System** module API (`/lipat/api/v1/system`) for login and data.

Documentation: see [docs/](docs/README.md) (start with `docs/authentication.md`).

- Dev server: Vite on `http://localhost:5173/lipat/admin/`, with `/api` proxied to Laravel.
- With Docker, the dev server is started for you (see `DOCKER.md` in the host app root).
- Production: `npm run build` writes to the host app's `public/lipat/admin`, and Laravel serves it at `/lipat/admin` (`Modules/Admin/routes/web.php`).

## Setup

1. Set up the host Laravel app and the **System** module first. This is where Laravel, `nwidart/laravel-modules` get installed, and where both repos are cloned into `Modules/System` and `Modules/Admin`. Follow `Modules/System/README.md` from the top, including `php artisan migrate` and `php artisan module:seed System`. Admin does nothing without it.
2. Install the frontend dependencies (this is only the React app, run it inside `Modules/Admin/react`; Laravel and nwidart are installed with Composer, not npm) (Node 16+; Node 20+ recommended):
   ```bash
   cd Modules/Admin/react
   npm install
   ```

## Run in development

Two terminals:

```bash
# 1. Laravel API (host app root)
php artisan serve                      # http://localhost:8000

# 2. React app
cd Modules/Admin/react && npm run dev  # http://localhost:5173/lipat/admin/
```

Log in with the seeded admin: username `admin`, password `admin#1234`.

If Laravel runs on another port, change the proxy target in `Modules/Admin/react/vite.config.js` (`server.proxy['/api']`).

## Build for production

```bash
cd Modules/Admin/react
npm run build
```

Then open `http://localhost:8000/lipat/admin`. If the build is missing, the route returns 404 with a hint. `public/lipat/admin` is a build output, so don't commit it.

## How it works

- `src/api.js`: axios instance with base URL `/lipat/api/v1/system` (override with `VITE_API_BASE`). It adds `Authorization: Bearer` from the `admin_access_token` cookie and hashes passwords with SHA-512 (what the System API expects).
- `src/auth.jsx`: `AuthProvider` / `useAuth()` (`user`, `login`, `logout`) and `RequireAuth`. On page load it restores the session by calling `GET /user/session/auth`. Any 401 from the API clears the session, so the user is sent back to login.
- Pages (`src/pages`):
  - `/login`: sign in. Unauthenticated visits to a protected page come here with `?redirectTo=` and return after login.
  - `/forgot`: asks for an email and requests a reset link.
  - `/forgot/reset?token=&hash=`: the page the email link opens. Sets a new password.
  - `/`: dashboard (protected), with logout.
- To add a protected page, add a `<Route>` wrapped in `<RequireAuth>` in `src/App.jsx`. To call a new System endpoint, add it in `Modules/System/routes/api.php`, then use `api.get('/your-path')`.
- The Vite `base` (`/lipat/admin/`) also sets the React Router basename, and it must match the Laravel route in `routes/web.php` and the build folder `public/lipat/admin`. The System `ADMIN_URL` must match where the app is served, or reset links will point to the wrong place.
