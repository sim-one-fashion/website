begin;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.staff_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'editor')),
  created_at timestamptz not null default now()
);

-- Look up membership without recursively applying policies on staff_members.
create function private.staff_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.staff_members where user_id = (select auth.uid());
$$;

revoke all on function private.staff_role() from public;
grant execute on function private.staff_role() to authenticated;

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> '')
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  description text not null default '',
  price_kobo bigint check (price_kobo >= 0),
  image_paths text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now()
);

create index products_category_idx on public.products (category_id);

create table public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> '')
);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.blog_categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (btrim(title) <> ''),
  excerpt text not null default '',
  body jsonb not null default '{}' check (jsonb_typeof(body) = 'object'),
  cover_image_path text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  publish_at timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'published' or publish_at is not null)
);

create index blog_posts_category_idx on public.blog_posts (category_id);
create index blog_posts_publish_idx on public.blog_posts (publish_at desc)
  where status = 'published';

create table public.academy_programmes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (btrim(title) <> ''),
  description text not null default '',
  fee_kobo bigint check (fee_kobo >= 0),
  registration_details text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now()
);

create table public.site_sections (
  section_key text primary key check (section_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  draft_content jsonb not null default '{}' check (jsonb_typeof(draft_content) = 'object'),
  published_content jsonb check (jsonb_typeof(published_content) = 'object')
);

-- Keep contact and announcement fields public-facing by design.
create table public.business_settings (
  id smallint primary key default 1 check (id = 1),
  email text,
  phone text,
  whatsapp_phone text check (whatsapp_phone ~ '^[1-9][0-9]{6,14}$'),
  address text,
  social_links jsonb not null default '{}' check (jsonb_typeof(social_links) = 'object'),
  announcement text
);

alter table public.staff_members enable row level security;
alter table public.business_settings enable row level security;
alter table public.site_sections enable row level security;

revoke all on public.staff_members, public.business_settings, public.site_sections
  from public, anon, authenticated;
grant select on public.staff_members to authenticated;
grant select on public.business_settings to anon, authenticated;
grant insert, update on public.business_settings to authenticated;
grant select, insert, update, delete on public.site_sections to authenticated;
grant select (section_key, published_content) on public.site_sections to anon;

create policy staff_can_read_own_membership on public.staff_members
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.staff_role()) = 'owner');

create policy public_can_read_business_settings on public.business_settings
  for select to anon, authenticated using (true);
create policy owner_can_insert_business_settings on public.business_settings
  for insert to authenticated with check ((select private.staff_role()) = 'owner');
create policy owner_can_update_business_settings on public.business_settings
  for update to authenticated
  using ((select private.staff_role()) = 'owner')
  with check ((select private.staff_role()) = 'owner');

-- Only the anonymous role can select the public projection. Staff can read drafts.
create policy anonymous_can_read_published_sections on public.site_sections
  for select to anon using (published_content is not null);
create policy staff_can_manage_sections on public.site_sections
  for all to authenticated
  using ((select private.staff_role()) in ('owner', 'editor'))
  with check ((select private.staff_role()) in ('owner', 'editor'));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'product_categories', 'products', 'blog_categories', 'blog_posts', 'academy_programmes'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
    execute format('grant select on public.%I to anon, authenticated', table_name);
    execute format('grant insert, update, delete on public.%I to authenticated', table_name);
    execute format(
      'create policy staff_can_manage_content on public.%I for all to authenticated
       using ((select private.staff_role()) in (''owner'', ''editor''))
       with check ((select private.staff_role()) in (''owner'', ''editor''))',
      table_name
    );
  end loop;
end;
$$;

create policy public_can_read_product_categories on public.product_categories
  for select to anon, authenticated using (true);
create policy public_can_read_blog_categories on public.blog_categories
  for select to anon, authenticated using (true);
create policy public_can_read_products on public.products
  for select to anon, authenticated using (status = 'published');
create policy public_can_read_posts on public.blog_posts
  for select to anon, authenticated using (status = 'published' and publish_at <= now());
create policy public_can_read_programmes on public.academy_programmes
  for select to anon, authenticated using (status = 'published');

-- Publish media via the Storage API. Keep unpublished images in the private bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('draft-media', 'draft-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

create policy staff_can_manage_site_media on storage.objects
  for all to authenticated
  using (
    bucket_id in ('public-media', 'draft-media')
    and (select private.staff_role()) in ('owner', 'editor')
  )
  with check (
    bucket_id in ('public-media', 'draft-media')
    and (select private.staff_role()) in ('owner', 'editor')
  );

commit;
