-- The friends decided there's nothing to hide from each other: no more PINs.
alter table public.preferences
  drop column if exists pin_hash,
  drop column if exists failed_pin_attempts,
  drop column if exists locked_until;
