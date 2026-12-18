-- Hair appointment requests.
-- The website's server is the only thing that reads or writes this table.
-- Row level security is on with no policies, and the public API roles have no
-- grants, so Supabase's auto-generated API can't reach it even with the
-- project's public (publishable/anon) key.

create table public.hair_requests (
  id uuid primary key default gen_random_uuid(),
  resident_name text not null check (btrim(resident_name) <> ''),
  services text[] not null check (cardinality(services) > 0),
  hall text not null check (btrim(hall) <> ''),
  -- Monday of the requested Monday–Friday week; null means "any week".
  week_start date check (week_start is null or extract(isodow from week_start) = 1),
  -- Repeat every N weeks; null means it happens once.
  repeat_weeks smallint check (repeat_weeks between 1 and 12),
  notes text not null default '',
  status text not null default 'open' check (status in ('open', 'done')),
  -- For a repeat: the finished request it was made from. Unique, so finishing
  -- a request can only ever add one follow-up.
  created_from uuid unique references public.hair_requests (id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

comment on table public.hair_requests is
  'Hair appointment requests from the nursing home booking site. Only the site''s server uses this table.';

create index hair_requests_status_week_idx on public.hair_requests (status, week_start);

alter table public.hair_requests enable row level security;
revoke all on table public.hair_requests from anon, authenticated;
