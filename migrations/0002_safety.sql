-- Links of deleted trees. A stranger must not be able to take one over, because QR cards already sent still point at it.
CREATE TABLE retired (slug TEXT PRIMARY KEY, key_hash TEXT NOT NULL, expires_at INTEGER NOT NULL);
-- Pages people reported. No name or address of the person reporting is kept.
CREATE TABLE reports (id INTEGER PRIMARY KEY AUTOINCREMENT, tree_id TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE, slug TEXT NOT NULL, reason TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX trees_updated ON trees(updated_at);
