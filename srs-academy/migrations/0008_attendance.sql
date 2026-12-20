-- Step 9: student attendance, once per batch per date (never per subject). A student with no mark is "not taken", never absent.
CREATE TABLE att_days (
  id INTEGER PRIMARY KEY,
  batch_id INTEGER NOT NULL REFERENCES batches(id),
  date TEXT NOT NULL, -- YYYY-MM-DD, Bangladesh time
  locked_at INTEGER,
  locked_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (batch_id, date)
);
CREATE INDEX att_days_date ON att_days(date);
CREATE TABLE att_marks (
  day_id INTEGER NOT NULL REFERENCES att_days(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'leave')),
  marked_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  marked_at INTEGER NOT NULL,
  PRIMARY KEY (day_id, student_id)
) WITHOUT ROWID;
-- Every change of an existing mark (before or after lock), with its reason.
CREATE TABLE att_changes (
  id INTEGER PRIMARY KEY,
  day_id INTEGER NOT NULL REFERENCES att_days(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  old TEXT NOT NULL,
  new TEXT NOT NULL,
  reason TEXT NOT NULL,
  by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  at INTEGER NOT NULL
);
CREATE INDEX att_changes_day ON att_changes(day_id);
