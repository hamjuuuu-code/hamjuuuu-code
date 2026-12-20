-- Step 13a: notices / event announcements on the A4 pad. ref = SRS/নোটিশ/<year>/<seq>, seq per year given by the server.
-- batches (JSON): [] = everyone; urgent notices can name batches.
CREATE TABLE notices (
  id INTEGER PRIMARY KEY,
  year INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('notice', 'event')),
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  sign TEXT NOT NULL DEFAULT '',
  urgent INTEGER NOT NULL DEFAULT 0,
  batches TEXT NOT NULL DEFAULT '[]',
  created_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (year, seq)
);
