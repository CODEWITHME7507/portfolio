-- ============================================================
-- Portfolio website database schema
-- Safe to re-run: uses "if not exists" / "drop ... if exists".
-- ============================================================

-- ------------------------------------------------------------
-- 1. Helper: keep updated_at current
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 2. Tables
-- ------------------------------------------------------------

-- 2.1 profiles: one row per login user. Only rows with is_admin = true
-- are shown publicly (that is you, the site owner).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  is_admin boolean not null default false,
  full_name text not null default '',
  headline text,
  bio text,
  avatar_path text,
  public_email text,
  location text,
  about_intro text,
  professional_interests text,
  career_objectives text,
  technical_background text,
  learning_journey text,
  future_goals text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.2 project categories
create table if not exists public.project_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.3 projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.project_categories (id) on delete set null,
  title text not null,
  slug text not null unique,
  description text not null default '',
  thumbnail_path text,
  business_problem text,
  objectives text,
  tools text[] not null default '{}',
  dataset_description text,
  analysis_process text,
  key_findings text,
  recommendations text,
  github_url text,
  project_date date not null default current_date,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  view_count integer not null default 0,
  search_vector tsvector generated always as (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(business_problem, '')
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.4 project screenshots
create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  storage_path text not null,
  alt_text text,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2.5 downloadable project files (documentation, datasets)
create table if not exists public.project_resources (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  kind text not null default 'documentation'
    check (kind in ('documentation', 'dataset', 'other')),
  file_path text not null,
  file_name text,
  file_size_bytes bigint,
  download_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2.6 video categories
create table if not exists public.video_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.7 videos (YouTube links only; no video files are stored)
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.video_categories (id) on delete set null,
  title text not null,
  slug text not null unique,
  description text not null default '',
  youtube_url text not null,
  youtube_id text not null,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  view_count integer not null default 0,
  published_at timestamptz not null default now(),
  search_vector tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.8 note categories
create table if not exists public.note_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.9 notes / learning resources
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.note_categories (id) on delete set null,
  title text not null,
  description text not null default '',
  subject text,
  file_path text not null,
  file_name text not null,
  file_type text not null
    check (file_type in ('pdf', 'docx', 'xlsx', 'csv', 'sql', 'ipynb')),
  file_size_bytes bigint,
  download_count integer not null default 0,
  is_published boolean not null default false,
  search_vector tsvector generated always as (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(subject, '')
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.10 skills (honest labels instead of fake percentages)
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  proficiency text not null default 'Beginner'
    check (proficiency in ('Learning', 'Beginner', 'Intermediate', 'Advanced')),
  description text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category, name)
);

-- 2.11 education
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  degree text not null,
  field_of_study text,
  start_date date,
  end_date date,
  description text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.12 certifications
create table if not exists public.certifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issuer text not null,
  issued_date date,
  description text,
  image_path text,
  verification_url text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.13 resume (always exactly one row, id = 1)
create table if not exists public.resume (
  id smallint primary key default 1 check (id = 1),
  professional_summary text,
  achievements text[] not null default '{}',
  pdf_path text,
  pdf_file_name text,
  download_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.14 contact messages (written by the server only; never public)
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  subject text not null check (
    subject in (
      'Job Opportunity',
      'Project Collaboration',
      'Business Inquiry',
      'General Question',
      'Other'
    )
  ),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'new'
    check (status in ('new', 'read', 'replied', 'archived')),
  ip_hash text,
  notification_sent_at timestamptz,
  confirmation_sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2.15 website settings (always exactly one row, id = 1)
create table if not exists public.website_settings (
  id smallint primary key default 1 check (id = 1),
  site_title text not null default 'My Portfolio',
  site_description text not null default '',
  hero_headline text,
  github_url text,
  linkedin_url text,
  youtube_url text,
  contact_email text,
  welcome_message text not null default 'Hey! Welcome to my Portfolio! 👋',
  character_dialogues text[] not null default array[
    'Want to explore my data analytics projects?',
    'Looking for study notes? I can help you find them.',
    'Feel free to check out my skills and resume!'
  ],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 3. Admin check (needs the profiles table to exist first)
-- ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and is_admin
  );
$$;

-- Create a profile row automatically whenever a login user is created.
-- New profiles are NEVER admin by default.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 4. Indexes (make searching and filtering fast)
-- ------------------------------------------------------------
create index if not exists projects_category_idx on public.projects (category_id);
create index if not exists projects_published_date_idx on public.projects (is_published, project_date desc);
create index if not exists projects_featured_idx on public.projects (is_featured) where is_published;
create index if not exists projects_tools_idx on public.projects using gin (tools);
create index if not exists projects_search_idx on public.projects using gin (search_vector);

create index if not exists project_images_project_idx on public.project_images (project_id, sort_order);
create index if not exists project_resources_project_idx on public.project_resources (project_id);

create index if not exists videos_category_idx on public.videos (category_id);
create index if not exists videos_published_idx on public.videos (is_published, published_at desc);
create index if not exists videos_search_idx on public.videos using gin (search_vector);

create index if not exists notes_category_idx on public.notes (category_id);
create index if not exists notes_published_idx on public.notes (is_published, created_at desc);
create index if not exists notes_file_type_idx on public.notes (file_type);
create index if not exists notes_search_idx on public.notes using gin (search_vector);

create index if not exists skills_category_idx on public.skills (category, sort_order);
create index if not exists education_sort_idx on public.education (sort_order);
create index if not exists certifications_date_idx on public.certifications (issued_date desc);
create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);
create index if not exists contact_messages_status_idx on public.contact_messages (status);

-- ------------------------------------------------------------
-- 5. updated_at triggers
-- ------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'project_categories', 'projects', 'video_categories', 'videos',
    'note_categories', 'notes', 'skills', 'education', 'certifications',
    'resume', 'website_settings'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I
       for each row execute function public.set_updated_at()', t
    );
  end loop;
end $$;

-- ------------------------------------------------------------
-- 6. Row Level Security
-- ------------------------------------------------------------

-- 6.1 Turn RLS on everywhere and give admins full access
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'project_categories', 'projects', 'project_images',
    'project_resources', 'video_categories', 'videos', 'note_categories',
    'notes', 'skills', 'education', 'certifications', 'resume',
    'contact_messages', 'website_settings'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Admins manage %1$s" on public.%1$I', t);
    execute format(
      'create policy "Admins manage %1$s" on public.%1$I
       for all to authenticated
       using ((select public.is_admin()))
       with check ((select public.is_admin()))', t
    );
  end loop;
end $$;

-- 6.2 Visitors can read PUBLISHED content only
do $$
declare t text;
begin
  foreach t in array array[
    'projects', 'videos', 'notes', 'skills', 'education', 'certifications'
  ]
  loop
    execute format('drop policy if exists "Public read published %1$s" on public.%1$I', t);
    execute format(
      'create policy "Public read published %1$s" on public.%1$I
       for select to anon, authenticated
       using (is_published)', t
    );
  end loop;
end $$;

-- 6.3 Visitors can read categories, resume text and site settings
do $$
declare t text;
begin
  foreach t in array array[
    'project_categories', 'video_categories', 'note_categories',
    'resume', 'website_settings'
  ]
  loop
    execute format('drop policy if exists "Public read %1$s" on public.%1$I', t);
    execute format(
      'create policy "Public read %1$s" on public.%1$I
       for select to anon, authenticated
       using (true)', t
    );
  end loop;
end $$;

-- 6.4 Visitors see only the owner's profile
drop policy if exists "Public read owner profile" on public.profiles;
create policy "Public read owner profile" on public.profiles
  for select to anon, authenticated
  using (is_admin);

-- 6.5 Images and resources are visible only if their project is published
drop policy if exists "Public read published project images" on public.project_images;
create policy "Public read published project images" on public.project_images
  for select to anon, authenticated
  using (exists (
    select 1 from public.projects p
    where p.id = project_id and p.is_published
  ));

drop policy if exists "Public read published project resources" on public.project_resources;
create policy "Public read published project resources" on public.project_resources
  for select to anon, authenticated
  using (exists (
    select 1 from public.projects p
    where p.id = project_id and p.is_published
  ));

-- contact_messages has NO public policy: only admins can read it.
-- The website saves messages from the server with the secret key.

-- ------------------------------------------------------------
-- 7. Table permissions (RLS above still decides which rows)
-- ------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select on
  public.profiles, public.project_categories, public.projects,
  public.project_images, public.project_resources, public.video_categories,
  public.videos, public.note_categories, public.notes, public.skills,
  public.education, public.certifications, public.resume,
  public.website_settings
to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
revoke all on public.contact_messages from anon;

-- ------------------------------------------------------------
-- 8. Counter functions (callable only from the server)
-- ------------------------------------------------------------
create or replace function public.increment_project_view(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.projects set view_count = view_count + 1
  where id = p_id and is_published;
$$;

create or replace function public.increment_video_view(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.videos set view_count = view_count + 1
  where id = p_id and is_published;
$$;

create or replace function public.increment_note_download(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.notes set download_count = download_count + 1
  where id = p_id and is_published;
$$;

create or replace function public.increment_project_resource_download(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.project_resources r
  set download_count = r.download_count + 1
  from public.projects p
  where r.id = p_id and p.id = r.project_id and p.is_published;
$$;

create or replace function public.increment_resume_download()
returns void language sql security definer set search_path = '' as $$
  update public.resume set download_count = download_count + 1 where id = 1;
$$;

revoke execute on function public.increment_project_view(uuid) from public, anon, authenticated;
revoke execute on function public.increment_video_view(uuid) from public, anon, authenticated;
revoke execute on function public.increment_note_download(uuid) from public, anon, authenticated;
revoke execute on function public.increment_project_resource_download(uuid) from public, anon, authenticated;
revoke execute on function public.increment_resume_download() from public, anon, authenticated;

grant execute on function public.increment_project_view(uuid) to service_role;
grant execute on function public.increment_video_view(uuid) to service_role;
grant execute on function public.increment_note_download(uuid) to service_role;
grant execute on function public.increment_project_resource_download(uuid) to service_role;
grant execute on function public.increment_resume_download() to service_role;

-- ------------------------------------------------------------
-- 9. Storage buckets and policies
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('resources', 'resources', false, 26214400, null)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins manage public-media files" on storage.objects;
create policy "Admins manage public-media files" on storage.objects
  for all to authenticated
  using (bucket_id = 'public-media' and (select public.is_admin()))
  with check (bucket_id = 'public-media' and (select public.is_admin()));

drop policy if exists "Admins manage resources files" on storage.objects;
create policy "Admins manage resources files" on storage.objects
  for all to authenticated
  using (bucket_id = 'resources' and (select public.is_admin()))
  with check (bucket_id = 'resources' and (select public.is_admin()));

-- ------------------------------------------------------------
-- 10. Starting rows (structure only, not fake content)
-- ------------------------------------------------------------
insert into public.website_settings (id) values (1) on conflict (id) do nothing;
insert into public.resume (id) values (1) on conflict (id) do nothing;

insert into public.project_categories (name, slug, sort_order) values
  ('Excel Projects', 'excel-projects', 1),
  ('SQL Projects', 'sql-projects', 2),
  ('Power BI Projects', 'power-bi-projects', 3),
  ('Python Projects', 'python-projects', 4),
  ('Statistics Projects', 'statistics-projects', 5),
  ('End-to-End Data Analytics Projects', 'end-to-end-data-analytics-projects', 6)
on conflict (slug) do nothing;

insert into public.note_categories (name, slug, sort_order) values
  ('Excel Notes', 'excel-notes', 1),
  ('SQL Notes', 'sql-notes', 2),
  ('Python Notes', 'python-notes', 3),
  ('Statistics Notes', 'statistics-notes', 4),
  ('Power BI Notes', 'power-bi-notes', 5),
  ('Data Analytics Notes', 'data-analytics-notes', 6),
  ('Interview Preparation', 'interview-preparation', 7),
  ('Practical Assignments', 'practical-assignments', 8)
on conflict (slug) do nothing;

-- ------------------------------------------------------------
-- Added in Phase 6: only valid 11-character YouTube IDs
-- ------------------------------------------------------------
alter table public.videos drop constraint if exists videos_youtube_id_format;
alter table public.videos
  add constraint videos_youtube_id_format
  check (youtube_id ~ '^[A-Za-z0-9_-]{11}$');