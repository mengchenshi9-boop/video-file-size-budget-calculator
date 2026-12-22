-- The measurement kit's events, aggregate only: no visitor identifier is kept.
CREATE TABLE IF NOT EXISTS site_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  created_at TEXT NOT NULL
);
