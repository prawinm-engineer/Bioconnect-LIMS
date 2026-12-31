CREATE TABLE IF NOT EXISTS devices (
    code TEXT PRIMARY KEY, due TEXT NOT NULL, qc TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS samples (
    id TEXT PRIMARY KEY, label TEXT UNIQUE NOT NULL, device TEXT REFERENCES devices(code),
    stage TEXT NOT NULL, created TEXT NOT NULL, approved TEXT, revision INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY, sample TEXT REFERENCES samples(id), raw TEXT NOT NULL,
    readings TEXT NOT NULL, imported TEXT NOT NULL, qc_id INTEGER NOT NULL, due TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS controls (
    id INTEGER PRIMARY KEY, device TEXT REFERENCES devices(code), reading REAL NOT NULL,
    z REAL NOT NULL, verdict TEXT NOT NULL, rule TEXT NOT NULL, recorded TEXT NOT NULL, note TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY, recorded TEXT NOT NULL, actor TEXT NOT NULL, target TEXT NOT NULL,
    action TEXT NOT NULL, before_value TEXT NOT NULL, after_value TEXT NOT NULL, reason TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS event_target ON events(target,id);
CREATE INDEX IF NOT EXISTS run_sample ON runs(sample,imported);
