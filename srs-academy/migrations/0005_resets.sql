-- Step 5: password reset by email. Only the sha256 of the token is stored. A row is deleted when used or replaced.
CREATE TABLE pw_resets (
  token_hash TEXT PRIMARY KEY,
  staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX pw_resets_staff ON pw_resets(staff_id);
