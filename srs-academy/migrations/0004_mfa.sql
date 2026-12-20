-- Step 4: owner MFA (authenticator app, TOTP). The secret is AES-GCM encrypted with the MFA_KEY Worker secret.
ALTER TABLE staff ADD COLUMN mfa_secret TEXT;
ALTER TABLE staff ADD COLUMN mfa_last_step INTEGER NOT NULL DEFAULT 0; -- last accepted 30 s step: a code works once
ALTER TABLE staff ADD COLUMN mfa_recovery TEXT; -- JSON list of sha256 hashes of unused one-time recovery codes
-- Password accepted, code still due. Lives 5 minutes. setup_secret is set only while MFA is being turned on.
CREATE TABLE mfa_pending (
  token_hash TEXT PRIMARY KEY,
  staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  setup_secret TEXT
);
