CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  day TEXT NOT NULL,                       -- UTC date, e.g. 2026-12-02
  status TEXT NOT NULL CHECK (status IN ('active','won','lost')),
  stage INTEGER NOT NULL DEFAULT 0,        -- index of the stage being played (10 once won)
  started_at INTEGER NOT NULL,             -- ms since epoch, server clock
  stage_started_at INTEGER NOT NULL,
  stage_times TEXT NOT NULL DEFAULT '[]',  -- JSON array of ms per cleared stage
  password TEXT,
  length INTEGER,
  total_ms INTEGER,
  name TEXT,
  hidden INTEGER NOT NULL DEFAULT 0,       -- 1 = filtered out of public boards
  fail_stage INTEGER,
  finished_at INTEGER,
  UNIQUE (player_id, day)                  -- one daily attempt per player per day
);
CREATE INDEX IF NOT EXISTS idx_runs_board ON runs (day, status, hidden, length, total_ms);
CREATE TABLE IF NOT EXISTS likes (
  run_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  PRIMARY KEY (run_id, player_id)
);
