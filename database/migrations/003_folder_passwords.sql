-- FILE HUB - Add optional password protection for folders
-- Run this in Supabase SQL Editor

alter table public.folders
  add column if not exists password_hash text;
