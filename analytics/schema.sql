CREATE TABLE IF NOT EXISTS analytics_daily (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  landing TEXT NOT NULL DEFAULT '',
  total REAL NOT NULL CHECK (total >= 0),
  PRIMARY KEY (day, event, source, landing)
);