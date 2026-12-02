alter table public.profiles
add column if not exists username text,
add column if not exists university text,
add column if not exists whatsapp text;

create unique index if not exists profiles_username_unique
on public.profiles (lower(username))
where username is not null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    username,
    university,
    whatsapp
  )
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'university',
    new.raw_user_meta_data ->> 'whatsapp'
  );

  return new;
end;
$$;
