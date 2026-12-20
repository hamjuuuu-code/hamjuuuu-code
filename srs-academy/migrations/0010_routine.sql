-- Step 11: weekly routine, one notebook per batch.
-- data (JSON): { pattern: 'all'|'smw'|'stt', fri: 0|1 (Friday closed), shift: text,
--   periods: [{ s: 'HH:MM', e: 'HH:MM', c: { '<day 0=Sat..6=Fri>': { sub, t (staff id or 0), tn (teacher name) } } }] }
-- ver guards two desks editing the same batch at once.
CREATE TABLE routines (
  batch_id INTEGER PRIMARY KEY REFERENCES batches(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  ver INTEGER NOT NULL DEFAULT 1,
  updated_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  updated_at INTEGER NOT NULL
);
