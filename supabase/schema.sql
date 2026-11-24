-- FIVE — anonymous know-how community
-- Run this once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Then enable Authentication → Providers → Anonymous sign-ins, and Google if you want it.

create extension if not exists pgcrypto;

-- 1. profiles ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default '',
  email text not null default '',
  handle_seed int not null default (100 + floor(random() * 900))::int,
  role text not null default 'builder'
    check (role in ('prototyper', 'builder', 'sweeper', 'grower', 'maintainer')),
  xp int not null default 0,
  xp_by_role jsonb not null default
    '{"prototyper":0,"builder":0,"sweeper":0,"grower":0,"maintainer":0}'::jsonb,
  activity_dates text[] not null default '{}',
  diagnosis jsonb,
  role_history jsonb not null default '[]'::jsonb,
  joined_at timestamptz not null default now()
);

-- 2. posts, threads, votes --------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_seed int not null,
  role text not null
    check (role in ('prototyper', 'builder', 'sweeper', 'grower', 'maintainer')),
  title text not null check (char_length(title) between 1 and 90),
  body text not null check (char_length(body) between 1 and 900),
  tags text[] not null default '{}',
  upvotes int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_role_idx on public.posts (role);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_seed int not null,
  role text not null
    check (role in ('prototyper', 'builder', 'sweeper', 'grower', 'maintainer')),
  body text not null check (char_length(body) between 1 and 500),
  likes int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

create table if not exists public.post_votes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.bookmarks (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

-- 3. slots ------------------------------------------------------------------
create table if not exists public.slot_states (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  slots int not null default 5 check (slots between 0 and 5),
  next_refill_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 4. row level security -----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.post_votes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.comment_likes enable row level security;
alter table public.slot_states enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "feed read" on public.posts;
create policy "feed read" on public.posts
  for select to authenticated using (true);
drop policy if exists "own posts write" on public.posts;
create policy "own posts write" on public.posts
  for insert to authenticated with check (author_id = (select auth.uid()));

drop policy if exists "comments read" on public.comments;
create policy "comments read" on public.comments
  for select to authenticated using (true);
drop policy if exists "own comments write" on public.comments;
create policy "own comments write" on public.comments
  for insert to authenticated with check (author_id = (select auth.uid()));

drop policy if exists "own votes" on public.post_votes;
create policy "own votes" on public.post_votes
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "own bookmarks read" on public.bookmarks;
create policy "own bookmarks read" on public.bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own bookmarks write" on public.bookmarks;
create policy "own bookmarks write" on public.bookmarks
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "own bookmarks delete" on public.bookmarks;
create policy "own bookmarks delete" on public.bookmarks
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own comment likes" on public.comment_likes;
create policy "own comment likes" on public.comment_likes
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "own slots" on public.slot_states;
create policy "own slots" on public.slot_states
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Upvote counts are written only through the function below.
revoke update on public.posts from authenticated;
revoke update on public.comments from authenticated;

-- 5. functions --------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nickname, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nickname', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'builder')
  )
  on conflict (id) do nothing;
  insert into public.slot_states (user_id, slots, next_refill_at)
  values (new.id, 5, null)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.toggle_post_vote(p_post uuid, p_on boolean)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  total int;
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in';
  end if;
  if p_on then
    insert into public.post_votes (post_id, user_id)
    values (p_post, (select auth.uid()))
    on conflict do nothing;
  else
    delete from public.post_votes
    where post_id = p_post and user_id = (select auth.uid());
  end if;
  select count(*) into total from public.post_votes where post_id = p_post;
  update public.posts set upvotes = total where id = p_post;
  return total;
end;
$$;

create or replace function public.toggle_comment_like(p_comment uuid, p_on boolean)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  total int;
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in';
  end if;
  if p_on then
    insert into public.comment_likes (comment_id, user_id)
    values (p_comment, (select auth.uid()))
    on conflict do nothing;
  else
    delete from public.comment_likes
    where comment_id = p_comment and user_id = (select auth.uid());
  end if;
  select count(*) into total from public.comment_likes where comment_id = p_comment;
  update public.comments set likes = total where id = p_comment;
  return total;
end;
$$;

create or replace function public.consume_slot()
returns table (slots int, next_refill_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := (select auth.uid());
  row_slots int;
  row_next timestamptz;
  refilled int;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;

  insert into public.slot_states (user_id, slots, next_refill_at)
  values (uid, 5, null)
  on conflict (user_id) do nothing;

  select s.slots, s.next_refill_at into row_slots, row_next
  from public.slot_states s
  where s.user_id = uid
  for update;

  if row_slots < 5 then
    if row_next is null then
      row_next := now() + interval '1 hour';
    elsif now() >= row_next then
      refilled := floor(extract(epoch from (now() - row_next)) / 3600)::int + 1;
      row_slots := least(5, row_slots + refilled);
      row_next := case when row_slots >= 5 then null else row_next + (refilled * interval '1 hour') end;
    end if;
  else
    row_next := null;
  end if;

  if row_slots > 0 then
    if row_slots = 5 then
      row_next := now() + interval '1 hour';
    end if;
    row_slots := row_slots - 1;
  end if;

  update public.slot_states
  set slots = row_slots, next_refill_at = row_next, updated_at = now()
  where user_id = uid;

  return query select row_slots, row_next;
end;
$$;

grant select, insert on public.posts to authenticated;
grant select, insert on public.comments to authenticated;
grant select, insert, delete on public.post_votes to authenticated;
grant select, insert, delete on public.bookmarks to authenticated;
grant select, insert, delete on public.comment_likes to authenticated;
grant select, insert, update on public.slot_states to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant execute on function public.toggle_post_vote(uuid, boolean) to authenticated;
grant execute on function public.toggle_comment_like(uuid, boolean) to authenticated;
grant execute on function public.consume_slot() to authenticated;

-- 6. realtime ---------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.posts;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.comments;
exception when duplicate_object then null;
end $$;
