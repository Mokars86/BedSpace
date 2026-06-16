-- ==============================================================================
-- BEDSPACE APP - SUPABASE SCHEMA INITIALIZATION SCRIPT
-- Copy and paste this script into your Supabase SQL Editor and hit "Run"
-- ==============================================================================

-- 1. Create PROFILES Table
-- This table stores extra user information like their role (owner/renter) and links directly to Supabase Auth.
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'renter', 'guest')),
  name TEXT,
  phone TEXT,
  avatar TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (id)
);

-- Turn on Row Level Security for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Allow users to view all profiles (needed for showing names across reservations/listings)
CREATE POLICY "Profiles are viewable by everyone." 
  ON public.profiles FOR SELECT USING (true);

-- Allow users to insert their own profile
CREATE POLICY "Users can insert their own profile." 
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile." 
  ON public.profiles FOR UPDATE USING (auth.uid() = id);


-- 2. Create LISTINGS Table
-- Stores the properties/beds created by owners.
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "ownerId" UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT,
  price NUMERIC(10, 2) NOT NULL,
  "availableFrom" TEXT,
  "isPublished" BOOLEAN DEFAULT true,
  image TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

-- Everyone can view published listings
CREATE POLICY "Published listings are viewable by everyone." 
  ON public.listings FOR SELECT USING ("isPublished" = true);

-- Owners can view all their listings (published and unpublished)
CREATE POLICY "Owners can view own listings." 
  ON public.listings FOR SELECT USING (auth.uid() = "ownerId");

-- Owners can insert listings
CREATE POLICY "Owners can create listings." 
  ON public.listings FOR INSERT WITH CHECK (auth.uid() = "ownerId");

-- Owners can update their listings
CREATE POLICY "Owners can update own listings." 
  ON public.listings FOR UPDATE USING (auth.uid() = "ownerId");

-- Owners can delete their listings
CREATE POLICY "Owners can delete own listings." 
  ON public.listings FOR DELETE USING (auth.uid() = "ownerId");


-- 3. Create RESERVATIONS Table
-- Handles the booking logic between renters and owners.
CREATE TABLE IF NOT EXISTS public.reservations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "listingId" UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  "renterId" UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  "ownerId" UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  "renterName" TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'canceled', 'completed')),
  amount NUMERIC(10, 2) NOT NULL,
  "checkIn" TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- Owners and Renters can view their own reservations
CREATE POLICY "Users can view their own reservations." 
  ON public.reservations FOR SELECT USING (auth.uid() = "ownerId" OR auth.uid() = "renterId");

-- Renters can insert reservations
CREATE POLICY "Renters can create reservations." 
  ON public.reservations FOR INSERT WITH CHECK (auth.uid() = "renterId");

-- Owners can update reservations (e.g. to mark as 'active' after cash received)
CREATE POLICY "Owners can update their reservations." 
  ON public.reservations FOR UPDATE USING (auth.uid() = "ownerId");


-- ==============================================================================
-- 4. Create MESSAGES Table
-- Handles chat communication between renters and owners.
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "reservationId" UUID NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  "senderId" UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  "receiverId" UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Users can read messages if they are the sender or the receiver
CREATE POLICY "Users can view their own messages." 
  ON public.messages FOR SELECT USING (auth.uid() = "senderId" OR auth.uid() = "receiverId");

-- Users can insert messages if they are the sender
CREATE POLICY "Users can send messages." 
  ON public.messages FOR INSERT WITH CHECK (auth.uid() = "senderId");


-- ==============================================================================
-- 4. AUTOMATED TRIGGER: CREATE PROFILE ON SIGNUP
-- Automatically creates a profile row when a user signs up using Supabase Auth.
-- Extracts role, name, and phone from the user's raw_user_meta_data.
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, role, name, phone, avatar)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'renter'),
    new.raw_user_meta_data->>'name',
    new.raw_user_meta_data->>'phone',
    'https://ui-avatars.com/api/?name=' || COALESCE(new.raw_user_meta_data->>'name', 'User')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to run the above function after a new user is inserted into auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- ==============================================================================
-- 5. OPTIONAL: MOCK DATA FOR TESTING
-- Replace 'ENTER_A_VALID_OWNER_UUID_HERE' and 'ENTER_A_VALID_RENTER_UUID_HERE' 
-- with actual user IDs from your Supabase Auth dashboard if you want to test data immediately.
-- ==============================================================================
/*
INSERT INTO public.listings ("id", "ownerId", "title", "type", "price", "availableFrom", "isPublished", "image")
VALUES 
  ('f7e7f1e6-0a2b-4e6f-9f1e-6f8d3f5d5b7a', 'ENTER_A_VALID_OWNER_UUID_HERE', 'Single Bunk - Room 4', 'Room 4-D', 128.00, 'July 15', true, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&q=80&w=300'),
  ('b5d2e4c1-9a7f-4c5e-8b3d-2e1f4a6c8b9d', 'ENTER_A_VALID_OWNER_UUID_HERE', 'Room 3 - Bed C', 'Lower Bunk', 15.00, 'July 15', true, 'https://images.unsplash.com/photo-1505693314120-0d443867891c?auto=format&fit=crop&q=80&w=300');

INSERT INTO public.reservations ("listingId", "renterId", "ownerId", "renterName", "status", "amount", "checkIn")
VALUES 
  ('b5d2e4c1-9a7f-4c5e-8b3d-2e1f4a6c8b9d', 'ENTER_A_VALID_RENTER_UUID_HERE', 'ENTER_A_VALID_OWNER_UUID_HERE', 'John Doe', 'active', 15.00, 'Jun 17, 2026'),
  ('f7e7f1e6-0a2b-4e6f-9f1e-6f8d3f5d5b7a', 'ENTER_A_VALID_RENTER_UUID_HERE', 'ENTER_A_VALID_OWNER_UUID_HERE', 'John Doe', 'pending', 128.00, 'Jul 15, 2026');
*/
