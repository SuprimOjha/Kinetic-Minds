-- Photo objects are written and read only by server routes using the server-only
-- Supabase key. Residents submit compressed bytes to /api/analyze; no browser
-- client receives direct bucket write permissions. Signed URLs are short-lived.
drop policy if exists "Residents upload report photos" on storage.objects;
drop policy if exists "Staff read report photos" on storage.objects;
