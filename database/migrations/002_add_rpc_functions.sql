-- FILE HUB - Add RPC function for incrementing download count
-- Run this AFTER 001_initial.sql

create or replace function public.increment_download_count(file_id uuid)
returns void as $$
begin
  update public.files
  set download_count = download_count + 1
  where id = file_id;
end;
$$ language 'plpgsql' security definer;
