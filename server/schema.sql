CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY, login_hash TEXT UNIQUE NOT NULL, invite TEXT UNIQUE NOT NULL,
  buddy TEXT REFERENCES students(id) ON DELETE SET NULL, pair TEXT,
  data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS student_buddy ON students(buddy);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY, author TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  pair TEXT, caption TEXT NOT NULL, at INTEGER NOT NULL, liked_by TEXT REFERENCES students(id) ON DELETE SET NULL,
  photo BLOB NOT NULL
);
CREATE INDEX IF NOT EXISTS wall_by_author ON posts(author,at);
CREATE INDEX IF NOT EXISTS wall_by_liker ON posts(liked_by);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  seat TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_by_expiry ON sessions(expires);
CREATE INDEX IF NOT EXISTS sessions_by_seat ON sessions(seat);
CREATE TABLE IF NOT EXISTS blocks (
  actor TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  target TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  reported INTEGER NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(actor,target)
);
CREATE INDEX IF NOT EXISTS blocks_target ON blocks(target);
