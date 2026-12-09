# Authentication (Admin React app)

This explains how the React app logs a user in and keeps them logged in. The server side (what the API checks and why) is in `Modules/System/docs/authentication.md`. Read that first if you have not.

## 1. The big picture

- The app has no server-side session of its own. After login the System API returns a **bearer token**; the app stores it in a **cookie** and sends it with every API request.
- On every page load the app asks the API "who am I?" with that token. If the answer is OK the user is logged in; if not, the token is thrown away and the user is sent to the login page.
- Any API answer of `401` (expired, logged out elsewhere, user disabled, password changed, ...) logs the user out automatically.

## 2. Where things live (`Modules/Admin/react/src`)

| File | Role |
|---|---|
| `api.js` | The axios instance used for all API calls: base URL, attaches the token, hashes passwords, turns errors into messages |
| `auth.jsx` | `AuthProvider`, the `useAuth()` hook and the `RequireAuth` guard: the whole login state lives here |
| `App.jsx` | The route table: which URL shows which page, and which are protected |
| `pages/Login.jsx` | Login form |
| `pages/Forgot.jsx` | "Enter your email" form |
| `pages/ResetPassword.jsx` | The page the email link opens |
| `pages/Dashboard.jsx` | Example protected page, with logout |
| `main.jsx` | Starts React and the router |

## 3. `api.js`: the API client

```js
export const api = axios.create({ baseURL: '/lipat/api/v1/system', ... });
```
- **Base URL** is `/lipat/api/v1/system` (override with `VITE_API_BASE`). It lives under `/lipat` so it works behind the server's path-based proxy.
- A **request interceptor** reads the cookie `admin_access_token` and adds `Authorization: Bearer <token>` if present. Pages never handle the token themselves.
- `hashPassword(plain)` returns `SHA-512(plain)` in uppercase. The API expects this instead of the plain password. **Always pass passwords through it** before sending (login, reset, change password).
- `errorMessage(err)` pulls a readable message out of the API's error envelope for display.

## 4. `auth.jsx`: the login state

`AuthProvider` wraps the whole app (see `App.jsx`) and exposes, through `useAuth()`:

| Value | Meaning |
|---|---|
| `user` | The logged-in admin (`name`, `username`, `email_address`, `hash`) or `null` |
| `loading` | `true` only while the app is checking an existing token on first load |
| `login(username, password)` | Logs in; throws on failure |
| `logout()` | Logs out |

What it does:

1. **Restore on page load.** If a token cookie exists, call `GET /user/session/auth`. Success → `user` is set. Failure → delete the cookie. While this runs, `loading` is `true` so protected pages show "Loading..." instead of flashing the login page.
2. **Global 401 handling.** A response interceptor watches every API answer. A `401` while a token exists → delete the cookie and set `user = null`. React then re-renders and `RequireAuth` redirects to login.
3. **`login()`** posts `{ username, password: hashPassword(password) }` to `/user/session/auth`, saves `result.access_token` in the cookie (`SameSite=Strict`), then fetches `/user/session/auth` to get the user profile.
4. **`logout()`** calls `GET /user/session/logout` (ignoring errors), deletes the cookie and clears `user`.

`RequireAuth` is the guard for pages:
```jsx
<Route path="/" element={<RequireAuth><Dashboard /></RequireAuth>} />
```
- While `loading`: shows "Loading...".
- No `user`: redirects to `/login?redirectTo=<current path>`.
- Otherwise: shows the page.

## 5. The login flow

```
User types username + password on /login
        |
Login.jsx -> useAuth().login(username, password)
        |
POST /user/session/auth  { username, password: SHA512(password) }
        |
   +----+-----------------------+
   | 401: wrong credentials     | 200: { access_token }
   v                            v
"Invalid username or       cookie admin_access_token = access_token
 password." shown               |
                           GET /user/session/auth  -> user profile
                                |
                           user is set -> navigate to ?redirectTo or "/"
```
`Login.jsx` also redirects an already logged-in user straight to the destination. The `redirectTo` value is only accepted if it starts with `/`, which prevents being redirected to another website.

## 6. Forgot and reset password

1. `/forgot` (`Forgot.jsx`): the user types their email; the app calls `GET /email_forgot_password?email=...`. It always shows "Check your email", whether or not the address exists (the server answers the same either way).
2. The user gets an email with a link `…/lipat/admin/forgot/reset?token=…&hash=…`. The server builds it from its `ADMIN_URL` setting.
3. `/forgot/reset` (`ResetPassword.jsx`) reads `token` and `hash` from the URL (no token → redirect to login). The user enters a new password twice; the app checks it is at least 6 characters and that both match, then calls `PUT /reset_password` with `{ token, hash, new_password: hashPassword(...) }`.
4. On success: "Your password has been reset" with a link to log in. On a bad or expired link the server's message is shown. All old sessions of that user have been ended by the server.

These pages are public (not wrapped in `RequireAuth`).

## 7. URLs and base paths

The app is served under `/lipat/admin`. That value is set **once**, as `base: '/lipat/admin/'` in `vite.config.js`; `main.jsx` reuses it for the router (`import.meta.env.BASE_URL`), so route paths in code are written without the prefix (`/login`, `/forgot`, `/`).

| Where | URL |
|---|---|
| Dev server | `http://localhost:5173/lipat/admin/` |
| Docker / production | `http://<server>/lipat/admin/` |
| API as the browser sees it | `/lipat/api/v1/system/...` |

If you change the base path, also change the Laravel route (`Modules/Admin/routes/web.php`), the build folder (`public/lipat/admin`), the proxy and `ADMIN_URL`. See `Modules/Admin/README.md`.

## 8. How to add a protected page

1. Create `src/pages/MyPage.jsx`.
2. Register it in `App.jsx`:
   ```jsx
   <Route path="/my-page" element={<RequireAuth><MyPage /></RequireAuth>} />
   ```
3. Call the API with `api`; the token is added for you:
   ```jsx
   import { api } from '../api';
   const { data } = await api.get('/some-endpoint');   // data.result holds the payload
   ```
4. Read the logged-in user with `const { user } = useAuth();`.

You do not need to handle expired sessions in a page: a `401` already logs the user out and redirects to login.

## 9. Security notes

- The token is in a normal (non-`HttpOnly`) cookie because JavaScript has to read it to build the header. That means a cross-site scripting bug could steal it. Avoid `dangerouslySetInnerHTML` and untrusted HTML.
- The cookie is `SameSite=Strict`. It is not marked `Secure` in code; when the site is served over HTTPS, add `secure: true` in `auth.jsx` where the cookie is set.
- Hashing the password in the browser does **not** replace HTTPS (see the System docs, section 3).
- Hiding a page with `RequireAuth` is only a convenience. The real protection is the API, which rejects requests without a valid token.

## 10. Running it

See `Modules/Admin/README.md` and `DOCKER.md` (host app root). Log in with `admin` / `admin#1234` (the seeded account).
