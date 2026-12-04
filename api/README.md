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

The separate `api/auth-worker` implementation provides GitHub sign-in, sessions, health, and profile-click endpoints using Cloudflare Workers and D1. It does not replace or alter the music-sync Worker configured by the repository's root `wrangler.jsonc`; deploy it with its own config. This Worker accepts the parent, daughter, and son Pages origins and returns OAuth to the site that started sign-in. The parent site permits only `KhadijaChahmoud`; both child sites permit `KhadijaDaughter`, `KhadijaSon`, and `KhadijaChahmoud`.

The D1 database starts empty. Existing user and click records in MongoDB or PostgreSQL are not copied automatically. Sessions are stored as SHA-256 token hashes; GitHub access tokens are used only for the profile request and are not persisted.

1. Authenticate Wrangler and create the free D1 database:

   ```powershell
   npx wrangler@4.168.0 login
   npx wrangler@4.168.0 d1 create simoouahbi-eco-auth
   ```

2. Copy the returned database ID into `api/auth-worker/wrangler.jsonc`, replacing `REPLACE_WITH_D1_DATABASE_ID`, then apply the schema and deploy:

   ```powershell
   npx wrangler@4.168.0 d1 migrations apply simoouahbi-eco-auth --remote --config api/auth-worker/wrangler.jsonc
   npx wrangler@4.168.0 deploy --config api/auth-worker/wrangler.jsonc
   ```

3. Use the `workers.dev` origin shown by Wrangler to replace `REPLACE_WITH_WORKER_HOST` in `GITHUB_CALLBACK_URL` in that config. Create a GitHub OAuth App with homepage `https://simoouahbighalinoa.github.io/` and callback URL exactly matching that value. Set `GITHUB_CLIENT_ID` in the config, store the client secret as a Worker secret, then deploy again:

   ```powershell
   npx wrangler@4.168.0 secret put GITHUB_CLIENT_SECRET --config api/auth-worker/wrangler.jsonc
   npx wrangler@4.168.0 deploy --config api/auth-worker/wrangler.jsonc
   ```

   Never put the GitHub client secret, cookies, or database credentials in the frontend or Git repository.

4. In each family GitHub repository, add the Worker origin (for example `https://simoouahbi-eco-auth.<account-subdomain>.workers.dev`) as the Actions repository variable `VITE_API_BASE_URL`, then rerun the GitHub Pages deployment workflow. This is a public API URL, not a secret.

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
