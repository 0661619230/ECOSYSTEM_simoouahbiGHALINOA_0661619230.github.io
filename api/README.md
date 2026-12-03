# ECO API

The API serves the static GitHub Pages frontend and stores data with Prisma. MongoDB is the default provider; PostgreSQL remains supported.

## Local setup

1. Copy `api/.env.example` to `api/.env` and set `DATABASE_URL` to your MongoDB connection string.
2. Set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `GITHUB_CALLBACK_URL` using a GitHub OAuth App. For local development, set the callback URL to `http://localhost:8787/auth/github/callback`.
3. Set `FRONTEND_URL=http://localhost:5173` and `ALLOWED_ORIGINS=http://localhost:5173`.
4. From the repository root, install the API dependencies if needed, then create the MongoDB collections and indexes:

   ```sh
   npm --prefix api install
   npm --prefix api run db:push:mongodb
   npm --prefix api run dev
   ```

5. In the root `.env` file, set `VITE_API_BASE_URL=http://localhost:8787`, then run the frontend with `npm run dev`.

The OAuth callback URL in the GitHub OAuth App must exactly match `GITHUB_CALLBACK_URL`. Use a separate OAuth App for production if its callback URL differs.

## GitHub registration and sign-in

Open the **Protected users** link in the frontend and choose **Continue with GitHub**. The first successful sign-in creates a user record; subsequent sign-ins update that same record. There is no separate password or registration form.

The API stores the GitHub account ID, username, available profile name/email, avatar URL, and profile URL in MongoDB's `protected_users` collection. It does not store GitHub access tokens. Login sessions are stored in `protected_user_sessions`; only a SHA-256 hash of each random session token is persisted. The browser receives the opaque token in an HTTP-only cookie.

To see a registered user in MongoDB Atlas, open the cluster's **Browse Collections** view, select the database named in `DATABASE_URL`, and open `protected_users`. A record appears after that user's first successful sign-in. Session hashes are in the separate `protected_user_sessions` collection.

The protected-users HTML/JavaScript is necessarily public because the frontend is static. User data is protected by the API session check, not by hiding the page or its source files.

## Production setup

- Host the API on a Node.js service; GitHub Pages only hosts the frontend.
- Configure the API host's `DATABASE_URL`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`, `FRONTEND_URL`, and `ALLOWED_ORIGINS` environment variables. Do not put database credentials or the GitHub client secret in frontend variables or source control.
- Set the frontend build variable `VITE_API_BASE_URL` to the API's HTTPS origin.
- Set the GitHub OAuth App callback URL to the API callback endpoint, for example `https://api.example.com/auth/github/callback`.
- For PostgreSQL, set `DATABASE_URL` to a PostgreSQL connection string and run `npm --prefix api run db:migrate:postgres`. MongoDB uses `npm --prefix api run db:push:mongodb`.

Production sign-in uses secure cross-site cookies when the frontend and API are on different sites. Some browsers restrict third-party cookies, so a custom frontend/API domain arrangement under the same site is more reliable than unrelated domains.

## Free Cloudflare Workers + D1 option

The separate `api/auth-worker` implementation provides GitHub sign-in, sessions, health, and profile-click endpoints using Cloudflare Workers and D1. It does not replace or alter the music-sync Worker configured by the repository's root `wrangler.jsonc`; deploy it with its own config. `FRONTEND_URLS` allowlists the exact protected-page URLs for Simo, Noa, and Adam, while `ALLOWED_ORIGINS` allowlists their exact site origins for credentialed API requests. OAuth return URLs must match `FRONTEND_URLS`; arbitrary redirects are rejected.

The D1 database starts empty. Existing user and click records in MongoDB or PostgreSQL are not copied automatically. Sessions are stored as SHA-256 token hashes; GitHub access tokens are used only for the profile request and are not persisted.

The D1 database and schema have already been created in the connected Cloudflare account. The separate Worker is deployed at `https://simoouahbi-eco-auth.simoouahbi-483.workers.dev`; the music-sync Worker was not changed. The D1 binding ID is saved in `api/auth-worker/wrangler.jsonc`. Existing MongoDB/PostgreSQL user and click records are not automatically copied.

The family Worker enforces `ALLOWED_GITHUB_LOGINS` before it stores a user or creates a session. Use only parent/guardian usernames; an empty allowlist denies sign-in.

To finish production GitHub sign-in:

1. In GitHub **Settings → Developer settings → OAuth Apps**, create a production OAuth App:

   - Homepage URL: `https://simoouahbighalinoa.github.io/`
   - Authorization callback URL: `https://simoouahbi-eco-auth.simoouahbi-483.workers.dev/auth/github/callback`
   - Request only the `read:user` scope; no GitHub access token is stored.

2. Replace `REPLACE_WITH_GITHUB_OAUTH_CLIENT_ID` in `api/auth-worker/wrangler.jsonc` with the OAuth App's Client ID. In PowerShell, from the repository root, save the Client Secret directly to Cloudflare (Wrangler prompts for it; do not put it in a file), then deploy:

   ```powershell
   npx wrangler@4.168.0 secret put GITHUB_CLIENT_SECRET --config api/auth-worker/wrangler.jsonc
   npx wrangler@4.168.0 deploy --config api/auth-worker/wrangler.jsonc
   ```

   Never put the GitHub Client Secret, cookies, or database credentials in the frontend or Git repository. The Client ID is public configuration; the Client Secret must remain a Cloudflare Worker secret.

3. In the Simo, 0661619230, Noa, and Adam GitHub repositories, add this Actions repository variable and redeploy GitHub Pages:

   ```text
   VITE_API_BASE_URL=https://simoouahbi-eco-auth.simoouahbi-483.workers.dev
   ```

   This is a public API URL, not a secret.    The production CORS allowlist contains the Simo, Noa, and Adam origins. Their Pages builds must include `return_to` with the current protected-page URL so the Worker can safely send each guardian back to the site that started sign-in.

### Local development at port 5196

The profile-site `.env.local` uses `VITE_API_BASE_URL=http://127.0.0.1:8787`; its Vite config pins the site to `http://127.0.0.1:5196/` and refuses to silently switch ports. Both local files are ignored by Git.

For local OAuth, create a **separate development GitHub OAuth App** because its callback differs from production:

- Homepage URL: `http://127.0.0.1:5196/`
- Authorization callback URL: `http://127.0.0.1:8787/auth/github/callback`

In the Worker repository, copy `api/auth-worker/.dev.vars.example` to `api/auth-worker/.dev.vars` and fill in the development OAuth App Client ID and Client Secret. `.dev.vars` is gitignored. Then start the local Worker in a second terminal:

```powershell
npm --prefix api run db:cloudflare-auth:local
npm --prefix api run dev:cloudflare-auth
```

Do not post OAuth secrets in chat or commit `.dev.vars`. Local D1 data is separate from the remote Cloudflare D1 database.

The Worker uses `SameSite=None; Secure` for the API-host session cookie so credentialed requests from GitHub Pages can send it. Browser third-party-cookie blocking can still prevent sign-in on `github.io`; the cookie belongs to the Worker host and is not expected to appear under the GitHub Pages host or in `document.cookie`. A custom frontend domain is needed for reliable same-site cookies if a browser blocks them.

## Endpoints

- `GET /healthz` — API health.
- `GET /auth/github` — starts GitHub OAuth.
- `GET /auth/github/callback` — validates OAuth state, upserts the user, and creates a session.
- `GET /api/auth/me` — returns the signed-in profile or `401`.
- `POST /api/auth/logout` — deletes the current session.
- `GET /api/profile-clicks` — returns the existing profile-click counter.
- `POST /api/profile-clicks` — increments the existing profile-click counter.

The browser must make `/api/auth/me` and `/api/auth/logout` requests with credentials enabled. Configure `ALLOWED_ORIGINS` with the exact frontend origin so the API can allow credentialed CORS requests.
