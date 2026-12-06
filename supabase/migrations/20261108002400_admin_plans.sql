-- Admin: sees users and changes their plan whenever they want.
--  * plan_source says who set the plan: 'store' (RevenueCat, via sync-plan) or
--    'admin'. sync-plan never lowers a plan the admin gave while it is in force;
--    a higher paid plan from the store still wins.
--  * Choosing "free" hands the plan back to the store.
--  * plan_until null = no end date.
-- Safe to run more than once.

alter table public.profiles add column if not exists plan_source text not null default 'store';
do $$ begin
  alter table public.profiles add constraint profiles_plan_source_check check (plan_source in ('store', 'admin'));
exception when duplicate_object then null;
end $$;
-- Not grantable to users: changed only by admin_set_plan and sync-plan (service role).

create or replace function public.admin_list_users(p_query text default null)
returns table (
  id uuid,
  nickname text,
  email text,
  plan text,
  plan_expires_at timestamptz,
  plan_source text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  return query
  select p.id, p.username, u.email::text, p.plan::text, p.plan_expires_at, p.plan_source, u.created_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where coalesce(btrim(p_query), '') = ''
     or p.username ilike '%' || btrim(p_query) || '%'
     or u.email ilike '%' || btrim(p_query) || '%'
  order by u.created_at desc
  limit 200;
end;
$$;
revoke all on function public.admin_list_users(text) from public, anon;
grant execute on function public.admin_list_users(text) to authenticated;

create or replace function public.admin_set_plan(p_user uuid, p_plan text, p_until timestamptz default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if p_plan not in ('free', 'pro', 'gold') then raise exception 'bad_plan'; end if;
  if p_plan <> 'free' and p_until is not null and p_until <= now() then raise exception 'bad_until'; end if;

  update public.profiles
  set plan = p_plan,
      plan_expires_at = case when p_plan = 'free' then null else p_until end,
      plan_source = case when p_plan = 'free' then 'store' else 'admin' end
  where id = p_user;
  if not found then raise exception 'user_not_found'; end if;
end;
$$;
revoke all on function public.admin_set_plan(uuid, text, timestamptz) from public, anon;
grant execute on function public.admin_set_plan(uuid, text, timestamptz) to authenticated;
