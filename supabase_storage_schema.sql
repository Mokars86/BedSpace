-- ==============================================================================
-- BEDSPACE APP - SUPABASE STORAGE SCHEMA
-- Copy and paste this script into your Supabase SQL Editor and hit "Run"
-- ==============================================================================

-- 1. Create the Storage Bucket
-- Creates a public bucket named "BedSpace" to store user avatars and listing images
INSERT INTO storage.buckets (id, name, public)
VALUES ('BedSpace', 'BedSpace', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Setup Security Policies for the Bucket

-- Allow public access to view any file in the BedSpace bucket
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'BedSpace');

-- Allow authenticated users to upload files to the BedSpace bucket
-- Note: The `auth.uid()::text` part of the check ensures they can only upload to folders matching their user ID.
-- However, for broader use (like listings), we'll allow authenticated users to insert files.
CREATE POLICY "Authenticated users can upload files"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'BedSpace' 
  AND auth.role() = 'authenticated'
);

-- Allow users to update their own files
CREATE POLICY "Users can update their own files"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'BedSpace' 
  AND auth.uid() = owner
);

-- Allow users to delete their own files
CREATE POLICY "Users can delete their own files"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'BedSpace' 
  AND auth.uid() = owner
);
