CREATE TABLE IF NOT EXISTS tournee_guest_invites (
  id TEXT PRIMARY KEY NOT NULL,
  rev TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tournee_guest_invites_expiry ON tournee_guest_invites(expires_at);
