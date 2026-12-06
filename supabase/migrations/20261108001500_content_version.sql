-- One number that changes whenever shared content (words, decks, grammar) changes.
-- Phones keep content for weeks and only ask for this tiny row now and then; when
-- it differs from what they saw, they reload the content. Safe to run more than once.

create table if not exists public.content_version (
  id         smallint primary key default 1 check (id = 1),
  version    bigint not null default 1,
  updated_at timestamptz not null default now()
);
insert into public.content_version (id) values (1) on conflict (id) do nothing;

alter table public.content_version enable row level security;
drop policy if exists "content_version is readable" on public.content_version;
create policy "content_version is readable" on public.content_version for select to authenticated using (true);
grant select on public.content_version to authenticated;
revoke insert, update, delete on public.content_version from anon, authenticated;

-- Bumped once per statement (not per row), so a big import is one bump.
create or replace function public.bump_content_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.content_version set version = version + 1, updated_at = now() where id = 1;
  return null;
end;
$$;
revoke all on function public.bump_content_version() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['words', 'decks', 'deck_words', 'grammar_topics'] loop
    execute format('drop trigger if exists bump_content_version on public.%I', t);
    execute format(
      'create trigger bump_content_version after insert or update or delete or truncate on public.%I
       for each statement execute function public.bump_content_version()', t);
  end loop;
end $$;
