-- ChemVerse Server-Side App State Persistence Table for Vercel + Supabase
-- Run this in Supabase SQL Editor after 001_initial_schema.sql.
-- RLS is enabled with NO public/anon policies: only the server-side
-- SUPABASE_SERVICE_ROLE_KEY can read or write this table.

CREATE TABLE IF NOT EXISTS chemverse_app_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE chemverse_app_state ENABLE ROW LEVEL SECURITY;
