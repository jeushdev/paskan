CREATE TABLE trees (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,          -- the current link
  key_hash TEXT NOT NULL,             -- SHA-256 of the private edit key
  data TEXT NOT NULL,                 -- JSON: name, hello, theme, orn, lights, wallets, wishes
  views INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
-- Every link a tree has ever had, so QR cards already sent keep working after a rename.
CREATE TABLE links (slug TEXT PRIMARY KEY, tree_id TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE);
CREATE INDEX links_tree ON links(tree_id);
CREATE TABLE claims (
  tree_id TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE,
  wish_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,           -- lets the person who claimed it undo it
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tree_id, wish_id)
);
CREATE TABLE cards (tree_id TEXT PRIMARY KEY REFERENCES trees(id) ON DELETE CASCADE, jpeg BLOB NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE hits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, expires_at INTEGER NOT NULL);
