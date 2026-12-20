-- Step 13c: Messages / SMS panel. Real sending is OFF: every send is recorded as a dry run ('dry_run'), nothing leaves the server.
-- One settings row. The provider key is AES-GCM sealed with MFA_KEY (never returned, never logged); only its last 4 characters are kept for the mask.
CREATE TABLE sms_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  provider TEXT NOT NULL DEFAULT '',
  sender TEXT NOT NULL DEFAULT '',
  key_enc TEXT,
  key_tail TEXT NOT NULL DEFAULT '',
  remind INTEGER NOT NULL DEFAULT 0, -- due reminders on the 5th and 10th (Asia/Dhaka); off by default
  updated_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  updated_at INTEGER
);
INSERT INTO sms_settings (id) VALUES (1);
-- Edited templates (due, result, notice). Missing row = built-in text.
CREATE TABLE sms_templates (
  key TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  updated_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  updated_at INTEGER
);
CREATE TABLE sms_sends (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('due', 'result', 'notice', 'custom', 'remind')),
  target TEXT NOT NULL, -- readable description of who it was for
  text TEXT NOT NULL,   -- the template / text as written
  n INTEGER NOT NULL,
  segments INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'dry_run',
  by_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  at INTEGER NOT NULL
);
CREATE INDEX sms_sends_at ON sms_sends(at);
CREATE TABLE sms_msgs (
  id INTEGER PRIMARY KEY,
  send_id INTEGER NOT NULL REFERENCES sms_sends(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  text TEXT NOT NULL,
  segments INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'dry_run'
);
CREATE INDEX sms_msgs_send ON sms_msgs(send_id);
-- One due reminder per student, fee month and day (no duplicates, no replay of missed days).
CREATE TABLE sms_reminded (
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  period TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (student_id, period, day)
) WITHOUT ROWID;
