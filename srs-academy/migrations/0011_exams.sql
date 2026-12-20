-- Step 12: exams (weekly / monthly / model test) per batch, marks per student per paper.
-- papers (JSON): [{ n: name, m: full marks }]; a paper is identified by its position, so papers with marks are never removed.
CREATE TABLE exams (
  id INTEGER PRIMARY KEY,
  batch_id INTEGER NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('weekly', 'monthly', 'model')),
  name TEXT NOT NULL,
  date TEXT NOT NULL, -- YYYY-MM-DD
  papers TEXT NOT NULL,
  locked_at INTEGER,
  locked_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  created_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX exams_batch ON exams(batch_id, date);
CREATE TABLE exam_marks (
  exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  paper INTEGER NOT NULL,
  marks REAL, -- NULL with absent = 1 means absent
  absent INTEGER NOT NULL DEFAULT 0,
  by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (exam_id, student_id, paper)
) WITHOUT ROWID;
