CREATE TABLE IF NOT EXISTS protected_users (
  id TEXT PRIMARY KEY NOT NULL,
  github_id TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  display_name TEXT,
  email TEXT,
  avatar_url TEXT,
  profile_url TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_login_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS protected_user_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES protected_users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS protected_user_sessions_user_id_idx
  ON protected_user_sessions(user_id);
CREATE INDEX IF NOT EXISTS protected_user_sessions_expires_at_idx
  ON protected_user_sessions(expires_at);

CREATE TABLE IF NOT EXISTS oauth_states (
  state_hash TEXT PRIMARY KEY NOT NULL,
  return_path TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS oauth_states_expires_at_idx
  ON oauth_states(expires_at);

CREATE TABLE IF NOT EXISTS profile_click_counter (
  id TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO profile_click_counter (id, count)
VALUES ('github-profile-clicks', 0);
