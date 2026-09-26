-- Where each flat is in the group's review: waiting to be reviewed,
-- shortlisted, or discarded. Discarding is never a delete, so it can be undone.
alter table public.listings
  add column if not exists status text not null default 'queue'
    check (status in ('queue', 'shortlisted', 'discarded')),
  add column if not exists status_changed_at timestamptz;

create index if not exists listings_status_idx on public.listings (status);
