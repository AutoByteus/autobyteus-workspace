CREATE TABLE briefs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'writing' CHECK (status IN ('writing', 'draft', 'approved')),
  conversation_id TEXT NOT NULL UNIQUE
);
