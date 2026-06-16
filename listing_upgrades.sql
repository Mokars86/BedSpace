-- ==============================================================================
-- BEDSPACE APP - SCHEMA UPGRADES FOR LISTINGS AND RESERVATIONS
-- Copy and paste this script into your Supabase SQL Editor and hit "Run"
-- ==============================================================================

DO $$ 
BEGIN
    -- Add spaceType to listings
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'listings' AND column_name = 'spaceType') THEN
        ALTER TABLE public.listings ADD COLUMN "spaceType" TEXT DEFAULT 'BedSpace';
    END IF;

    -- Add currency to listings
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'listings' AND column_name = 'currency') THEN
        ALTER TABLE public.listings ADD COLUMN "currency" TEXT DEFAULT '$';
    END IF;

    -- Add checkoutDate to reservations
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'reservations' AND column_name = 'checkoutDate') THEN
        ALTER TABLE public.reservations ADD COLUMN "checkoutDate" TEXT;
    END IF;

    -- Add spaceType to reservations
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'reservations' AND column_name = 'spaceType') THEN
        ALTER TABLE public.reservations ADD COLUMN "spaceType" TEXT;
    END IF;

    -- Add currency to reservations
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'reservations' AND column_name = 'currency') THEN
        ALTER TABLE public.reservations ADD COLUMN "currency" TEXT DEFAULT '$';
    END IF;
END $$;
