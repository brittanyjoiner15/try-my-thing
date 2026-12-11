-- What Product Hunt says about a user, kept apart from what they wrote in their profile. Same model as github_profiles.
-- Filled by /auth/producthunt/callback when someone connects Product Hunt (lib/producthunt.js).
-- The profile form uses it to fill empty fields and suggest values, and /products lists the launches to import.
-- Keyed to auth.users (not profiles) because people can connect on /onboarding, before their first profile save.
create table producthunt_profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null,
  name text,
  headline text,
  avatar_url text,
  twitter_username text,
  website_url text,
  launches jsonb not null default '[]', -- [{ "slug", "name", "tagline", "website", "url", "thumbnail_url", "votes", "launched_at" }], newest first
  fetched_at timestamptz not null default now()
);

-- Same model as every other table: RLS on, no policies, only server code with the secret key reads it.
alter table producthunt_profiles enable row level security;

-- The Product Hunt launch a product was imported from, so /products can mark it as already added.
alter table products add column producthunt_slug text;
