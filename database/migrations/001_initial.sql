-- FILE HUB Database Migration
-- Enable extensions
create extension if not exists "pgcrypto";

-- ============================================
-- ADMINS (via Supabase Auth, profile table)
-- ============================================
create table if not exists public.admins (
  id uuid references auth.users not null primary key,
  email text unique not null,
  role text check (role in ('super_admin', 'admin')) default 'admin',
  full_name text,
  created_at timestamptz default now() not null,
  last_login_at timestamptz
);

alter table public.admins enable row level security;

-- ============================================
-- CATEGORIES
-- ============================================
create table if not exists public.categories (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  slug text unique not null,
  description text,
  icon text,
  color text,
  status text check (status in ('active', 'inactive')) default 'active',
  sort_order integer default 0,
  parent_id uuid references public.categories(id) on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.categories enable row level security;

-- ============================================
-- FOLDERS
-- ============================================
create table if not exists public.folders (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  slug text not null,
  description text,
  parent_id uuid references public.folders(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  unique (slug, parent_id)
);

alter table public.folders enable row level security;

-- ============================================
-- FILES
-- ============================================
create table if not exists public.files (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  original_filename text not null,
  storage_key text not null,
  mime_type text not null,
  extension text not null,
  size bigint not null,
  category_id uuid references public.categories(id) on delete set null,
  folder_id uuid references public.folders(id) on delete set null,
  current_version_id uuid,
  visibility text check (visibility in ('public', 'private')) default 'public',
  download_enabled boolean default true,
  download_count integer default 0,
  status text check (status in ('active', 'archived', 'deleted')) default 'active',
  deleted_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.files enable row level security;

-- ============================================
-- FILE VERSIONS
-- ============================================
create table if not exists public.file_versions (
  id uuid default gen_random_uuid() primary key,
  file_id uuid references public.files(id) on delete cascade not null,
  version_number integer not null,
  storage_key text not null,
  filename text not null,
  mime_type text not null,
  size bigint not null,
  change_note text,
  created_by uuid references public.admins(id) on delete set null,
  created_at timestamptz default now() not null
);

alter table public.file_versions enable row level security;

create index if not exists idx_file_versions_file_id on public.file_versions(file_id);
create index if not exists idx_file_versions_version on public.file_versions(file_id, version_number);

-- ============================================
-- DOWNLOAD LOGS
-- ============================================
create table if not exists public.download_logs (
  id uuid default gen_random_uuid() primary key,
  file_id uuid references public.files(id) on delete cascade not null,
  version_id uuid references public.file_versions(id) on delete set null,
  downloaded_at timestamptz default now() not null,
  status text check (status in ('success', 'failed')) default 'success',
  ip_address text,
  user_agent text,
  anonymous_session_id text
);

alter table public.download_logs enable row level security;

create index if not exists idx_download_logs_file_id on public.download_logs(file_id);
create index if not exists idx_download_logs_downloaded_at on public.download_logs(downloaded_at);

-- ============================================
-- ACTIVITY LOGS
-- ============================================
create table if not exists public.activity_logs (
  id uuid default gen_random_uuid() primary key,
  admin_id uuid references public.admins(id) on delete set null,
  action text not null,
  target_type text not null check (target_type in ('file', 'category', 'folder', 'version', 'setting')),
  target_id text not null,
  metadata jsonb,
  created_at timestamptz default now() not null
);

alter table public.activity_logs enable row level security;

create index if not exists idx_activity_logs_admin_id on public.activity_logs(admin_id);
create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at);

-- ============================================
-- SYSTEM SETTINGS
-- ============================================
create table if not exists public.system_settings (
  id uuid default gen_random_uuid() primary key,
  setting_key text unique not null,
  setting_value text not null,
  updated_at timestamptz default now() not null
);

alter table public.system_settings enable row level security;

-- ============================================
-- INDEXES for performance
-- ============================================
create index if not exists idx_files_visibility_status on public.files(visibility, status);
create index if not exists idx_files_category_id on public.files(category_id);
create index if not exists idx_files_folder_id on public.files(folder_id);
create index if not exists idx_files_created_at on public.files(created_at);
create index if not exists idx_files_download_count on public.files(download_count);
create index if not exists idx_categories_status on public.categories(status);
create index if not exists idx_folders_parent_id on public.folders(parent_id);

-- ============================================
-- RLS POLICIES
-- ============================================

-- Admins: full access to their own profile
create policy "Admins can read own profile"
  on public.admins for select
  using (auth.uid() = id);

create policy "Admins can update own profile"
  on public.admins for update
  using (auth.uid() = id);

-- Categories: public read active, admin full
create policy "Public read active categories"
  on public.categories for select
  using (status = 'active');

create policy "Admins manage categories"
  on public.categories for all
  using (auth.uid() is not null);

-- Folders: public read, admin full
create policy "Public read folders"
  on public.folders for select
  using (true);

create policy "Admins manage folders"
  on public.folders for all
  using (auth.uid() is not null);

-- Files: public read active+public, admin full
create policy "Public read public active files"
  on public.files for select
  using (visibility = 'public' and status = 'active');

create policy "Admins manage files"
  on public.files for all
  using (auth.uid() is not null);

-- File versions: public read for public files, admin full
create policy "Public read file versions of public files"
  on public.file_versions for select
  using (
    exists (
      select 1 from public.files f
      where f.id = file_versions.file_id
        and f.visibility = 'public'
        and f.status = 'active'
    )
  );

create policy "Admins manage file versions"
  on public.file_versions for all
  using (auth.uid() is not null);

-- Download logs: public insert, admin read
create policy "Public insert download logs"
  on public.download_logs for insert
  with check (true);

create policy "Admins read download logs"
  on public.download_logs for select
  using (auth.uid() is not null);

-- Activity logs: admin insert and read
create policy "Admins manage activity logs"
  on public.activity_logs for all
  using (auth.uid() is not null);

-- System settings: public read, admin manage
create policy "Public read system settings"
  on public.system_settings for select
  using (true);

create policy "Admins manage system settings"
  on public.system_settings for all
  using (auth.uid() is not null);

-- ============================================
-- UPDATED_AT triggers
-- ============================================
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language 'plpgsql' security definer;

create trigger update_categories_updated_at
  before update on public.categories
  for each row execute function public.update_updated_at_column();

create trigger update_folders_updated_at
  before update on public.folders
  for each row execute function public.update_updated_at_column();

create trigger update_files_updated_at
  before update on public.files
  for each row execute function public.update_updated_at_column();

create trigger update_system_settings_updated_at
  before update on public.system_settings
  for each row execute function public.update_updated_at_column();

-- ============================================
-- SEED DEFAULT SYSTEM SETTINGS
-- ============================================
insert into public.system_settings (setting_key, setting_value) values
  ('max_file_size_mb', '100'),
  ('allow_registration', 'false'),
  ('site_name', 'FILE HUB'),
  ('site_description', 'Hệ thống quản lý và chia sẻ tài liệu trực tuyến')
on conflict (setting_key) do nothing;
