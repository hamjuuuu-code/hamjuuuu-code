-- Step 10: fees, receipts, expenses. Money in poisha (1/100 taka). Months are 'YYYY-MM', dates 'YYYY-MM-DD' (Bangladesh time).
-- Cash/bank ledger = receipts not voided (in) + approved expenses (out); nothing is ever deleted.
ALTER TABLE students ADD COLUMN fee_ver INTEGER NOT NULL DEFAULT 0; -- bumped on every fee change, so two payments can't take the same due twice

-- Monthly fee from a month on. batch row = batch fee; student row = that student's own fee (amount NULL = back to the batch fee).
CREATE TABLE fee_rates (
  id INTEGER PRIMARY KEY,
  batch_id INTEGER REFERENCES batches(id),
  student_id INTEGER REFERENCES students(id),
  from_month TEXT NOT NULL,
  amount INTEGER CHECK (amount IS NULL OR amount >= 0),
  by_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  at INTEGER NOT NULL,
  CHECK ((batch_id IS NULL) != (student_id IS NULL))
);
CREATE UNIQUE INDEX fee_rates_b ON fee_rates(batch_id, from_month) WHERE batch_id IS NOT NULL;
CREATE UNIQUE INDEX fee_rates_s ON fee_rates(student_id, from_month) WHERE student_id IS NOT NULL;

CREATE TABLE waivers (
  student_id INTEGER NOT NULL REFERENCES students(id),
  month TEXT NOT NULL,
  reason TEXT NOT NULL,
  by_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (student_id, month)
);
CREATE TABLE waiver_log (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  month TEXT NOT NULL,
  waived INTEGER NOT NULL, -- 1 waived, 0 taken back
  reason TEXT NOT NULL,
  by_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  at INTEGER NOT NULL
);

-- Receipt numbers are given by the server: R<yy>-<00001>, per calendar year.
CREATE TABLE receipts (
  id INTEGER PRIMARY KEY,
  year INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  no TEXT NOT NULL UNIQUE,
  tok TEXT UNIQUE,
  student_id INTEGER NOT NULL REFERENCES students(id),
  kind TEXT NOT NULL CHECK (kind IN ('fee', 'admission')),
  method TEXT NOT NULL CHECK (method IN ('cash', 'bank')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  paid_on TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  by_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  at INTEGER NOT NULL,
  void_at INTEGER,
  void_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  void_reason TEXT,
  UNIQUE (year, seq)
);
CREATE INDEX receipts_student ON receipts(student_id);
CREATE INDEX receipts_paid ON receipts(paid_on);
CREATE TABLE receipt_lines (
  receipt_id INTEGER NOT NULL REFERENCES receipts(id),
  month TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  PRIMARY KEY (receipt_id, month)
);

-- Office submits; the owner approves before it counts. The owner's own entries are approved at once.
CREATE TABLE expenses (
  id INTEGER PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL CHECK (method IN ('cash', 'bank')),
  bill_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  by_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  decided_by INTEGER REFERENCES staff(id) ON DELETE SET NULL,
  decided_at INTEGER,
  decision_note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX expenses_date ON expenses(bill_date);

-- Admission payments already saved on students become admission receipts (cash, on the admission date).
INSERT INTO receipts (year, seq, no, student_id, kind, method, amount, paid_on, by_id, at)
SELECT y, n, printf('R%02d-%05d', y % 100, n), id, 'admission', 'cash', pay, adm_date, created_by, created_at
FROM (SELECT id, pay, adm_date, created_by, created_at, CAST(substr(adm_date, 1, 4) AS INTEGER) AS y,
        ROW_NUMBER() OVER (PARTITION BY substr(adm_date, 1, 4) ORDER BY adm_date, id) AS n
      FROM students WHERE pay > 0);
