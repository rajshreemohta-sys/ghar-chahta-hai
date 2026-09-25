-- One row per friend. Only the server (using the secret key) can read or
-- write this table: RLS is on with no policies, and the public roles have
-- no privileges, so the browser-facing keys can't touch it.

create table if not exists public.preferences (
  person              text primary key check (person in ('riya', 'meera', 'kavita')),
  max_rent            integer not null check (max_rent between 1000 and 200000),
  excluded_areas      text[]  not null default '{}',
  -- [{ "label": "Office in Hinjewadi", "maxMinutes": 30 }]
  anchors             jsonb   not null default '[]'::jsonb,
  -- { "lift": { "level": "must_have" }, "balcony": { "level": "nice_to_have", "weight": "medium" } }
  -- A feature that is missing means "dont_care".
  features            jsonb   not null default '{}'::jsonb,
  min_bathrooms       integer not null default 1 check (min_bathrooms between 1 and 4),
  pin_hash            text    not null,
  failed_pin_attempts integer not null default 0,
  locked_until        timestamptz,
  submitted_at        timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

alter table public.preferences enable row level security;
revoke all on public.preferences from anon, authenticated;
