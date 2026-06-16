-- ==============================================================================
-- BEDSPACE APP - ADVERTISEMENT AUTOMATION & SCHEMA
-- Copy and paste this script into your Supabase SQL Editor and hit "Run"
-- ==============================================================================

-- 1. Add 'designation' column to listings table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'listings' AND column_name = 'designation') THEN
        ALTER TABLE public.listings ADD COLUMN designation TEXT;
    END IF;
END $$;

-- 2. AUTOMATED LISTING DELISTING (Database Trigger)
-- When a reservation is created, immediately delist the space
CREATE OR REPLACE FUNCTION delist_space_on_reservation()
RETURNS TRIGGER AS $$
BEGIN
  -- If a new reservation is pending or active, hide the listing
  UPDATE public.listings 
  SET "isPublished" = false 
  WHERE id = NEW."listingId";
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_delist_space ON public.reservations;
CREATE TRIGGER trigger_delist_space
AFTER INSERT ON public.reservations
FOR EACH ROW
EXECUTE FUNCTION delist_space_on_reservation();

-- 3. THE 24-HOUR GARBAGE COLLECTOR LOOP (pg_cron)
-- Note: pg_cron requires the extension to be enabled in Supabase Database settings.
-- This job runs every 1 minute and expires unpaid reservations older than 24 hours.
-- It then reactivates those specific listings back to the marketplace.

CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'garbage_collect_unpaid_reservations',
  '* * * * *', -- Runs every minute
  $$
    WITH expired_reservations AS (
      UPDATE public.reservations 
      SET status = 'expired'
      WHERE status = 'pending' 
        AND (timestamp::timestamptz + interval '24 hours') < now()
      RETURNING "listingId"
    )
    UPDATE public.listings
    SET "isPublished" = true
    WHERE id IN (SELECT "listingId" FROM expired_reservations);
  $$
);
