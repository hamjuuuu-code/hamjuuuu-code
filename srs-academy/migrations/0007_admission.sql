-- Step 8: programs, batches and student admissions. Nothing is pre-seeded.
-- classes: JSON list of class numbers ("1".."12"); [] = no fixed class. Archived rows stay (old IDs keep working).
CREATE TABLE programs (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  classes TEXT NOT NULL DEFAULT '[]',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE batches (
  id INTEGER PRIMARY KEY,
  program_id INTEGER NOT NULL REFERENCES programs(id),
  class TEXT NOT NULL DEFAULT '', -- '' = no fixed class
  name TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX batches_program ON batches(program_id);
-- roll: per batch + admission year, given by the server at save. sid never changes once issued.
CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  sid TEXT NOT NULL UNIQUE,
  batch_id INTEGER NOT NULL REFERENCES batches(id),
  year INTEGER NOT NULL,
  roll INTEGER NOT NULL,
  adm_date TEXT NOT NULL,
  name_bn TEXT NOT NULL DEFAULT '',
  name_en TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  guardian TEXT NOT NULL DEFAULT '',
  gphone TEXT NOT NULL DEFAULT '',
  dob TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  school TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT '',
  blood TEXT NOT NULL DEFAULT '',
  pay INTEGER NOT NULL DEFAULT 0, -- admission payment in poisha (1/100 taka)
  photo_key TEXT, -- private R2 object (optimized JPEG only)
  created_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (batch_id, year, roll)
);
CREATE INDEX students_created ON students(created_at);
