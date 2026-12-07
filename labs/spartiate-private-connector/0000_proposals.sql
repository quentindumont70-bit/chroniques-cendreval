CREATE TABLE IF NOT EXISTS proposals (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, proposal_id TEXT, kind TEXT, expires INTEGER);
