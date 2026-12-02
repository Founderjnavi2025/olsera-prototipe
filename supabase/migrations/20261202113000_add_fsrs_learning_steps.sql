alter table public.user_card_states
add column if not exists learning_steps integer not null default 0;
