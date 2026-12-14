-- Elenor tools dashboard. Every statement is safe to run more than once
-- (scripts/migrate.mjs runs the whole file on each deploy of a change).

-- One row per health check of one tool. Raw checks are kept 92 days.
CREATE TABLE IF NOT EXISTS checks (
  id          bigserial PRIMARY KEY,
  tool_id     text        NOT NULL,
  checked_at  timestamptz NOT NULL DEFAULT now(),
  result      text        NOT NULL CHECK (result IN ('ok', 'slow', 'fail')),
  status_code integer,
  ms          integer,
  final_url   text,
  error       text
);
CREATE INDEX IF NOT EXISTS checks_tool_time ON checks (tool_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS checks_time ON checks (checked_at DESC);

-- A day's checks per tool, in Cairo time, for the uptime bars. Kept a year.
CREATE TABLE IF NOT EXISTS check_days (
  tool_id text    NOT NULL,
  day     date    NOT NULL,
  total   integer NOT NULL,
  ok      integer NOT NULL,
  slow    integer NOT NULL,
  fail    integer NOT NULL,
  avg_ms  integer,
  PRIMARY KEY (tool_id, day)
);

-- A tool is down from its second failed check in a row until it answers again.
CREATE TABLE IF NOT EXISTS incidents (
  id         bigserial PRIMARY KEY,
  tool_id    text        NOT NULL,
  opened_at  timestamptz NOT NULL DEFAULT now(),
  closed_at  timestamptz,
  cause      text        NOT NULL
);
CREATE INDEX IF NOT EXISTS incidents_tool ON incidents (tool_id, opened_at DESC);
-- At most one open incident per tool.
CREATE UNIQUE INDEX IF NOT EXISTS incidents_one_open ON incidents (tool_id) WHERE closed_at IS NULL;

-- The delivery status of each project, edited on /ops/status.
CREATE TABLE IF NOT EXISTS project_status (
  project_id  text        PRIMARY KEY,
  stage       text        NOT NULL,
  progress    integer     NOT NULL CHECK (progress BETWEEN 0 AND 100),
  status      text        NOT NULL CHECK (status IN ('live', 'progress', 'hold', 'blocked', 'done')),
  reason      text        NOT NULL DEFAULT '',
  next_step   text        NOT NULL DEFAULT '',
  source      text        NOT NULL DEFAULT '',
  milestones  jsonb       NOT NULL DEFAULT '[]'::jsonb,
  draft       boolean     NOT NULL DEFAULT false,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Every change to a project's status, so the board can show its history.
CREATE TABLE IF NOT EXISTS status_events (
  id         bigserial PRIMARY KEY,
  project_id text        NOT NULL,
  at         timestamptz NOT NULL DEFAULT now(),
  kind       text        NOT NULL CHECK (kind IN ('imported', 'edited', 'reviewed')),
  -- { "status": ["hold", "live"], "progress": [80, 90], ... }: only what changed.
  changes    jsonb       NOT NULL DEFAULT '{}'::jsonb,
  reason     text        NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS status_events_project ON status_events (project_id, at DESC);
CREATE INDEX IF NOT EXISTS status_events_time ON status_events (at DESC);

-- Where a tool's login is kept: a file path or a hint, never the password itself.
ALTER TABLE project_status ADD COLUMN IF NOT EXISTS access_note text NOT NULL DEFAULT '';
