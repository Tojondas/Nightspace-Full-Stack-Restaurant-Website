-- Optional migration: allow explicit 'rejected', 'confirmed', and 'cancelled' status values
-- on public.reservations alongside legacy 'pending', 'reviewed', and 'archived'.

ALTER TABLE public.reservations
  DROP CONSTRAINT IF EXISTS reservations_status_check;

ALTER TABLE public.reservations
  ADD CONSTRAINT reservations_status_check
  CHECK (status IN ('pending', 'reviewed', 'archived', 'confirmed', 'cancelled', 'rejected'));
