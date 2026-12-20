-- Step 7: owner's audit log. Never holds passwords, tokens or codes. actor_id is NULL for system/CLI actions.
CREATE TABLE audit (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  actor_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target TEXT
);
CREATE INDEX audit_at ON audit(at);
