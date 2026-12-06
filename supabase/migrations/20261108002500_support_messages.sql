-- "Bize yaz": players send a message from the app; the admin reads it in the
-- admin panel. No e-mail address or mail service needed.
--  * Players only send (at most 5 a day); they can't read the table.
--  * The admin lists, resolves and deletes messages.
-- Safe to run more than once.

create table if not exists public.support_messages (
  id          bigint generated always as identity primary key,
  user_id     uuid references public.profiles (id) on delete set null,
  topic       text not null check (topic in ('soru', 'hata', 'öneri', 'ödeme', 'diğer')),
  message     text not null check (char_length(message) between 5 and 2000),
  app_info    text check (char_length(app_info) <= 200),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists support_messages_open_idx on public.support_messages (resolved_at, created_at desc);
create index if not exists support_messages_user_idx on public.support_messages (user_id, created_at desc);
alter table public.support_messages enable row level security; -- no policies: only the functions below
revoke all on public.support_messages from public, anon, authenticated;

create or replace function public.send_support_message(p_topic text, p_message text, p_app_info text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_text text := btrim(coalesce(p_message, ''));
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  if p_topic not in ('soru', 'hata', 'öneri', 'ödeme', 'diğer') then raise exception 'bad_topic'; end if;
  if char_length(v_text) < 5 then raise exception 'message_too_short'; end if;
  if char_length(v_text) > 2000 then raise exception 'message_too_long'; end if;
  if (select count(*) from public.support_messages
      where user_id = v_me and created_at > now() - interval '1 day') >= 5 then
    raise exception 'too_many_messages';
  end if;
  insert into public.support_messages (user_id, topic, message, app_info)
  values (v_me, p_topic, v_text, left(nullif(btrim(coalesce(p_app_info, '')), ''), 200));
end;
$$;
revoke all on function public.send_support_message(text, text, text) from public, anon;
grant execute on function public.send_support_message(text, text, text) to authenticated;

create or replace function public.admin_list_messages(p_open_only boolean default true)
returns table (
  id bigint,
  created_at timestamptz,
  topic text,
  message text,
  app_info text,
  resolved_at timestamptz,
  nickname text,
  email text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select m.id, m.created_at, m.topic, m.message, m.app_info, m.resolved_at, p.username, u.email::text
  from public.support_messages m
  left join public.profiles p on p.id = m.user_id
  left join auth.users u on u.id = m.user_id
  where not p_open_only or m.resolved_at is null
  order by m.created_at desc
  limit 200;
end;
$$;
revoke all on function public.admin_list_messages(boolean) from public, anon;
grant execute on function public.admin_list_messages(boolean) to authenticated;

create or replace function public.admin_resolve_message(p_id bigint, p_resolved boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.support_messages set resolved_at = case when p_resolved then now() end where id = p_id;
end;
$$;
revoke all on function public.admin_resolve_message(bigint, boolean) from public, anon;
grant execute on function public.admin_resolve_message(bigint, boolean) to authenticated;

create or replace function public.admin_delete_message(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  delete from public.support_messages where id = p_id;
end;
$$;
revoke all on function public.admin_delete_message(bigint) from public, anon;
grant execute on function public.admin_delete_message(bigint) to authenticated;
