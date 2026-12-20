-- Failed sign-in counters for cooldown. key = 'e:'/'i:' + sha256 of email or IP (never stored plain).
CREATE TABLE login_fails (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  first_at INTEGER NOT NULL,
  locked_until INTEGER NOT NULL DEFAULT 0
);
