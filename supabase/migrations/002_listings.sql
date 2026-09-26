-- Flats the friends find. Like preferences, only the server can read or
-- write this table (RLS on, no policies, no public privileges).

create table if not exists public.listings (
  id          uuid primary key default gen_random_uuid(),
  added_by    text not null check (added_by in ('riya', 'meera', 'kavita')),
  nickname    text check (char_length(nickname) <= 80),
  url         text check (char_length(url) <= 500),
  rent        integer not null check (rent between 1000 and 500000),
  area        text not null,
  floor       integer not null check (floor between 0 and 60),
  bedrooms    integer not null check (bedrooms between 1 and 6),
  bathrooms   integer not null check (bathrooms between 1 and 6),
  -- { "lift": true, "parking": false, ... } — every feature from the shared list
  features    jsonb not null default '{}'::jsonb,
  -- [{ "person": "kavita", "anchorLabel": "Office in Hinjewadi", "minutes": 25 }]
  commutes    jsonb not null default '[]'::jsonb,
  notes       text check (char_length(notes) <= 500),
  created_at  timestamptz not null default now()
);

create index if not exists listings_created_at_idx on public.listings (created_at desc);

alter table public.listings enable row level security;
revoke all on public.listings from anon, authenticated;
