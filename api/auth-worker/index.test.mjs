import assert from 'node:assert/strict';
import test from 'node:test';
import { handleRequest } from './index.mjs';

class FakeD1 {
  statements = [];

  prepare(query) {
    const statement = {
      bind: (...values) => {
        statement.values = values;
        return statement;
      },
      run: async () => {
        this.statements.push({ query, values: statement.values ?? [] });
        return { success: true };
      },
      first: async () => {
        if (query.includes('SELECT return_path FROM oauth_states')) {
          const state = this.statements.find(({ query: savedQuery }) => savedQuery.includes('INSERT INTO oauth_states'));
          return { return_path: state?.values[1] ?? 'https://simoouahbighalinoa.github.io/protectedUSERS_root_path_secure/' };
        }
        if (query.includes('SELECT id FROM protected_users')) return { id: 'user-1' };
        if (query.includes('FROM protected_user_sessions s')) {
          return {
            expires_at: Date.now() + 60_000,
            id: 'user-1',
            github_id: '12345',
            username: 'test-user',
            display_name: 'Test User',
            email: null,
            avatar_url: null,
            profile_url: 'https://github.com/test-user',
            created_at: '2026-01-01T00:00:00.000Z',
            last_login_at: '2026-01-02T00:00:00.000Z',
          };
        }
        return { ok: 1 };
      },
    };
    return statement;
  }
}

function makeEnv(overrides = {}) {
  return {
    AUTH_DB: new FakeD1(),
    ALLOWED_ORIGINS: 'https://simoouahbighalinoa.github.io,https://noaouahbi.github.io,https://adamghaliouahbi.github.io',
    ALLOWED_GITHUB_LOGINS: 'test-user',
    FRONTEND_URL: 'https://simoouahbighalinoa.github.io',
    FRONTEND_URLS: [
      'https://simoouahbighalinoa.github.io/protectedUSERS_root_path_secure/',
      'https://simoouahbighalinoa.github.io/0661619230.github.io/protectedUSERS_root_path_secure/',
      'https://noaouahbi.github.io/protectedUSERS_root_path_secure/',
      'https://adamghaliouahbi.github.io/protectedUSERS_root_path_secure/',
    ].join(','),
    GITHUB_CLIENT_ID: 'test-client-id',
    GITHUB_CLIENT_SECRET: 'test-client-secret',
    GITHUB_CALLBACK_URL: 'https://simoouahbi-eco-auth.example.workers.dev/auth/github/callback',
    ...overrides,
  };
}

test('OAuth start stores a hashed state and sets a host-only HttpOnly cookie', async () => {
  const env = makeEnv();
  const response = await handleRequest(
    new Request('https://simoouahbi-eco-auth.example.workers.dev/auth/github?return_to=https%3A%2F%2Fsimoouahbighalinoa.github.io%2F0661619230.github.io%2FprotectedUSERS_root_path_secure%2F'),
    env,
  );
  const location = new URL(response.headers.get('Location'));
  const cookie = response.headers.get('Set-Cookie') ?? '';
  const insert = env.AUTH_DB.statements.find(({ query }) => query.includes('INSERT INTO oauth_states'));

  assert.equal(response.status, 302);
  assert.equal(location.origin, 'https://github.com');
  assert.equal(location.pathname, '/login/oauth/authorize');
  assert.equal(location.searchParams.get('client_id'), 'test-client-id');
  assert.equal(insert.values[1], 'https://simoouahbighalinoa.github.io/0661619230.github.io/protectedUSERS_root_path_secure/');
  assert.match(insert.values[0], /^[a-f0-9]{64}$/);
  assert.match(cookie, /^eco_github_oauth_state=[A-Za-z0-9_-]+;/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Path=\/auth\/github\/callback/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /; Secure/);
  assert.doesNotMatch(cookie, /Domain=/i);
});

test('OAuth start rejects an external return URL and falls back to a known Pages path', async () => {
  const env = makeEnv();
  await handleRequest(
    new Request('https://simoouahbi-eco-auth.example.workers.dev/auth/github?return_to=https%3A%2F%2Fevil.example'),
    env,
  );
  const insert = env.AUTH_DB.statements.find(({ query }) => query.includes('INSERT INTO oauth_states'));

  assert.equal(insert.values[1], 'https://simoouahbighalinoa.github.io/protectedUSERS_root_path_secure/');
});

test('API preflight allows only the configured frontend origin and credentials', async () => {
  const env = makeEnv();
  const allowed = await handleRequest(new Request('https://auth.example.workers.dev/api/auth/me', {
    method: 'OPTIONS',
    headers: { Origin: 'https://simoouahbighalinoa.github.io' },
  }), env);
  const rejected = await handleRequest(new Request('https://auth.example.workers.dev/api/auth/me', {
    method: 'OPTIONS',
    headers: { Origin: 'https://untrusted.example' },
  }), env);

  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), 'https://simoouahbighalinoa.github.io');
  assert.equal(allowed.headers.get('Access-Control-Allow-Credentials'), 'true');
  assert.equal(rejected.status, 403);
  assert.equal(rejected.headers.get('Access-Control-Allow-Origin'), null);

  const familyOrigin = await handleRequest(new Request('https://auth.example.workers.dev/api/auth/me', {
    method: 'OPTIONS',
    headers: { Origin: 'https://noaouahbi.github.io' },
  }), env);
  assert.equal(familyOrigin.status, 204);
  assert.equal(familyOrigin.headers.get('Access-Control-Allow-Origin'), 'https://noaouahbi.github.io');
});

test('health endpoint confirms the Worker is using D1', async () => {
  const response = await handleRequest(new Request('https://auth.example.workers.dev/healthz'), makeEnv());

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok', databaseProvider: 'cloudflare-d1' });
});

test('OAuth callback creates a hashed session and returns to the originating Pages path', async (context) => {
  const env = makeEnv();
  const start = await handleRequest(
    new Request('https://simoouahbi-eco-auth.example.workers.dev/auth/github?return_to=https%3A%2F%2Fsimoouahbighalinoa.github.io%2F0661619230.github.io%2FprotectedUSERS_root_path_secure%2F'),
    env,
  );
  const stateCookie = (start.headers.get('Set-Cookie') ?? '').match(/eco_github_oauth_state=([^;,]+)/)?.[1];
  const state = new URL(start.headers.get('Location')).searchParams.get('state');
  assert.ok(stateCookie);
  assert.equal(stateCookie, state);

  const originalFetch = globalThis.fetch;
  context.after(() => {
    globalThis.fetch = originalFetch;
  });
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url === 'https://github.com/login/oauth/access_token') {
      return Response.json({ access_token: 'temporary-test-access-token' });
    }
    assert.equal(url, 'https://api.github.com/user');
    return Response.json({
      id: 12345,
      login: 'test-user',
      name: 'Test User',
      email: null,
      avatar_url: null,
      html_url: 'https://github.com/test-user',
    });
  };

  const callback = await handleRequest(new Request(
    `https://simoouahbi-eco-auth.example.workers.dev/auth/github/callback?code=one-time-code&state=${state}`,
    { headers: { Cookie: `eco_github_oauth_state=${state}; eco_protected_user_session=old-session` } },
  ), env);
  const callbackCookies = callback.headers.get('Set-Cookie') ?? '';
  const sessionToken = callbackCookies.match(/eco_protected_user_session=([^;,]+)/)?.[1];
  const sessionInsert = env.AUTH_DB.statements.find(({ query }) => query.includes('INSERT INTO protected_user_sessions'));

  assert.equal(callback.status, 302);
  assert.equal(new URL(callback.headers.get('Location')).href, 'https://simoouahbighalinoa.github.io/0661619230.github.io/protectedUSERS_root_path_secure/');
  assert.ok(sessionToken);
  assert.match(callbackCookies, /HttpOnly/);
  assert.match(callbackCookies, /SameSite=None/);
  assert.match(callbackCookies, /; Secure/);
  assert.doesNotMatch(callbackCookies, /Domain=/i);
  assert.match(sessionInsert.values[0], /^[a-f0-9]{64}$/);
  assert.notEqual(sessionInsert.values[0], sessionToken);
  assert.equal(sessionInsert.values[1], 'user-1');
  assert.equal(JSON.stringify(env.AUTH_DB.statements).includes('temporary-test-access-token'), false);

  const meResponse = await handleRequest(new Request('https://simoouahbi-eco-auth.example.workers.dev/api/auth/me', {
    headers: {
      Cookie: `eco_protected_user_session=${sessionToken}`,
      Origin: 'https://simoouahbighalinoa.github.io',
    },
  }), env);
  assert.equal(meResponse.status, 200);
  assert.equal(meResponse.headers.get('Access-Control-Allow-Credentials'), 'true');
  assert.deepEqual((await meResponse.json()).user, {
    id: 'user-1',
    githubId: '12345',
    username: 'test-user',
    displayName: 'Test User',
    email: null,
    avatarUrl: null,
    profileUrl: 'https://github.com/test-user',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastLoginAt: '2026-01-02T00:00:00.000Z',
  });
});

test('OAuth callback denies accounts outside the configured guardian allowlist', async (context) => {
  const env = makeEnv({ ALLOWED_GITHUB_LOGINS: 'approved-guardian' });
  const start = await handleRequest(
    new Request('https://simoouahbi-eco-auth.example.workers.dev/auth/github?return_to=https%3A%2F%2Fnoaouahbi.github.io%2FprotectedUSERS_root_path_secure%2F'),
    env,
  );
  const stateCookie = (start.headers.get('Set-Cookie') ?? '').match(/eco_github_oauth_state=([^;,]+)/)?.[1];
  const state = new URL(start.headers.get('Location')).searchParams.get('state');

  const originalFetch = globalThis.fetch;
  context.after(() => {
    globalThis.fetch = originalFetch;
  });
  globalThis.fetch = async (input) => {
    if (String(input) === 'https://github.com/login/oauth/access_token') {
      return Response.json({ access_token: 'temporary-test-access-token' });
    }
    return Response.json({
      id: 12345,
      login: 'test-user',
      name: 'Test User',
      email: null,
      avatar_url: null,
      html_url: 'https://github.com/test-user',
    });
  };

  const response = await handleRequest(new Request(
    `https://simoouahbi-eco-auth.example.workers.dev/auth/github/callback?code=one-time-code&state=${state}`,
    { headers: { Cookie: `eco_github_oauth_state=${stateCookie}` } },
  ), env);
  const location = new URL(response.headers.get('Location'));

  assert.equal(response.status, 302);
  assert.equal(location.href, 'https://noaouahbi.github.io/protectedUSERS_root_path_secure/?auth=access_denied');
  assert.equal(env.AUTH_DB.statements.some(({ query }) => query.includes('INSERT INTO protected_users')), false);
});
