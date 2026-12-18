-- Stylist initials for "Mark as done" and "Delete".
-- Deleting from the site now keeps the row as a record of who deleted it and
-- when; the site hides rows with deleted_at set.

alter table public.hair_requests
  add column completed_by text check (completed_by ~ '^[A-Z]{1,4}$'),
  add column deleted_at timestamptz,
  add column deleted_by text check (deleted_by ~ '^[A-Z]{1,4}$'),
  add constraint hair_requests_deleted_together check ((deleted_at is null) = (deleted_by is null));

comment on column public.hair_requests.completed_by is 'Initials of the stylist who marked it done.';
comment on column public.hair_requests.deleted_at is 'When it was deleted on the site. Deleted rows are hidden from the site, not erased.';
comment on column public.hair_requests.deleted_by is 'Initials of the stylist who deleted it.';
