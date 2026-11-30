-- ============================================================================
-- NIGHTSPACE Supabase Storage Migration (Optional Cloud Upload Bucket)
-- Run once in Supabase SQL Editor when hosting Admin Panel on a separate domain
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'nightspace-media',
  'nightspace-media',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = TRUE,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS "Public can view nightspace media" ON storage.objects;
CREATE POLICY "Public can view nightspace media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'nightspace-media');

DROP POLICY IF EXISTS "Admins can upload nightspace media" ON storage.objects;
CREATE POLICY "Admins can upload nightspace media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'nightspace-media' AND public.is_nightspace_admin());

DROP POLICY IF EXISTS "Admins can update nightspace media" ON storage.objects;
CREATE POLICY "Admins can update nightspace media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'nightspace-media' AND public.is_nightspace_admin())
  WITH CHECK (bucket_id = 'nightspace-media' AND public.is_nightspace_admin());

DROP POLICY IF EXISTS "Admins can delete nightspace media" ON storage.objects;
CREATE POLICY "Admins can delete nightspace media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'nightspace-media' AND public.is_nightspace_admin());
