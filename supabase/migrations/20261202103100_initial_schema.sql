
-- =========================================
-- OSLERA DATABASE v1
-- =========================================

create extension if not exists pgcrypto;

-- 1. USER PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  role text not null default 'student'
    check (role in ('student', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. DECKS
create table public.decks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text,
  created_by uuid references auth.users(id) on delete set null,
  visibility text not null default 'public'
    check (visibility in ('public', 'private')),
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. FLASHCARDS
create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks(id) on delete cascade,
  question text not null,
  answer text not null,
  explanation text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. FSRS STATE (per user per card)
create table public.user_card_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  flashcard_id uuid not null references public.flashcards(id) on delete cascade,
  due_at timestamptz not null default now(),
  stability double precision,
  difficulty double precision,
  elapsed_days double precision not null default 0,
  scheduled_days double precision not null default 0,
  reps integer not null default 0,
  lapses integer not null default 0,
  state text not null default 'new'
    check (state in ('new', 'learning', 'review', 'relearning')),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, flashcard_id)
);

-- 5. REVIEW HISTORY
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  flashcard_id uuid not null references public.flashcards(id) on delete cascade,
  rating smallint not null check (rating between 1 and 4),
  reviewed_at timestamptz not null default now(),
  elapsed_days double precision,
  scheduled_days double precision,
  state text,
  created_at timestamptz not null default now()
);

-- 6. BOOKMARKS
create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  flashcard_id uuid not null references public.flashcards(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, flashcard_id)
);

-- 7. SUBSCRIPTIONS
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null default 'free',
  status text not null default 'inactive'
    check (status in ('trialing', 'active', 'expired', 'inactive', 'cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  payment_provider text,
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- INDEXES
create index decks_status_idx on public.decks(status);
create index flashcards_deck_idx on public.flashcards(deck_id);
create index card_states_due_idx on public.user_card_states(user_id, due_at);
create index reviews_user_date_idx on public.reviews(user_id, reviewed_at);
create index bookmarks_user_idx on public.bookmarks(user_id);
create index subscriptions_user_idx on public.subscriptions(user_id);

-- ADMIN CHECK
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- AUTO CREATE PROFILE AFTER SIGNUP
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- ENABLE RLS
alter table public.profiles enable row level security;
alter table public.decks enable row level security;
alter table public.flashcards enable row level security;
alter table public.user_card_states enable row level security;
alter table public.reviews enable row level security;
alter table public.bookmarks enable row level security;
alter table public.subscriptions enable row level security;

-- PROFILES POLICIES
create policy "Read own profile"
on public.profiles for select
to authenticated
using (id = (select auth.uid()) or public.is_admin());

create policy "Update own profile"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()) and role = 'student');

create policy "Admin manage profiles"
on public.profiles for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- DECK POLICIES
create policy "Read published or own decks"
on public.decks for select
to authenticated
using (
  (status = 'published' and visibility = 'public')
  or created_by = (select auth.uid())
  or public.is_admin()
);

create policy "Admin or creator insert decks"
on public.decks for insert
to authenticated
with check (
  created_by = (select auth.uid())
  or public.is_admin()
);

create policy "Admin or creator update decks"
on public.decks for update
to authenticated
using (created_by = (select auth.uid()) or public.is_admin())
with check (created_by = (select auth.uid()) or public.is_admin());

create policy "Admin or creator delete decks"
on public.decks for delete
to authenticated
using (created_by = (select auth.uid()) or public.is_admin());

-- FLASHCARD POLICIES
create policy "Read accessible flashcards"
on public.flashcards for select
to authenticated
using (
  exists (
    select 1 from public.decks d
    where d.id = deck_id
      and (
        (d.status = 'published' and d.visibility = 'public')
        or d.created_by = (select auth.uid())
        or public.is_admin()
      )
  )
);

create policy "Manage flashcards in own decks"
on public.flashcards for all
to authenticated
using (
  exists (
    select 1 from public.decks d
    where d.id = deck_id
      and (d.created_by = (select auth.uid()) or public.is_admin())
  )
)
with check (
  exists (
    select 1 from public.decks d
    where d.id = deck_id
      and (d.created_by = (select auth.uid()) or public.is_admin())
  )
);

-- USER CARD STATES
create policy "Manage own card states"
on public.user_card_states for all
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- REVIEW HISTORY
create policy "Read own reviews"
on public.reviews for select
to authenticated
using (user_id = (select auth.uid()) or public.is_admin());

create policy "Insert own reviews"
on public.reviews for insert
to authenticated
with check (user_id = (select auth.uid()));

-- BOOKMARKS
create policy "Manage own bookmarks"
on public.bookmarks for all
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- SUBSCRIPTIONS
create policy "Read own subscription"
on public.subscriptions for select
to authenticated
using (user_id = (select auth.uid()) or public.is_admin());

create policy "Admin manage subscriptions"
on public.subscriptions for all
to authenticated
using (public.is_admin())
with check (public.is_admin());
