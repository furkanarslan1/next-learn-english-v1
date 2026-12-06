-- Membership plans: free (1 active deck), pro (5), gold (unlimited).
-- Same limits as lib/plans.ts. The plan is written only by the sync-plan edge
-- function (service role) after it asked RevenueCat; users cannot change it.
-- A paid plan whose time ran out counts as free, so expiry needs no cron job.
-- Existing progress is kept: limits only stop NEW decks, topics and duels.
-- Safe to run more than once.

alter table public.profiles add column if not exists plan text not null default 'free';
alter table public.profiles add column if not exists plan_expires_at timestamptz;
do $$ begin
  alter table public.profiles add constraint profiles_plan_check check (plan in ('free', 'pro', 'gold'));
exception when duplicate_object then null;
end $$;
-- Users may still only update username/display_name (grant in 0700); plan is not grantable.

create or replace function public.plan_of(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
           when p.plan in ('pro', 'gold') and (p.plan_expires_at is null or p.plan_expires_at > now()) then p.plan
           else 'free'
         end
  from public.profiles p where p.id = p_user;
$$;
revoke all on function public.plan_of(uuid) from public, anon, authenticated;

-- 1) Active decks: 1 / 5 / unlimited (was a flat 3).
create or replace function public.enforce_max_active_decks()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit int := case public.plan_of(new.user_id) when 'gold' then null when 'pro' then 5 else 1 end;
begin
  if v_limit is null then return new; end if;
  -- Already active (start_deck's "on conflict do nothing"): not a new deck.
  if exists (select 1 from public.user_decks where user_id = new.user_id and deck_id = new.deck_id) then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if (select count(*) from public.user_decks where user_id = new.user_id) >= v_limit then
    raise exception 'max_active_decks';
  end if;
  return new;
end;
$$;

-- 2) Grammar: the free plan can start A1–A2 topics. Topics already started keep working.
create or replace function public.enforce_grammar_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- The insert also runs for upserts on a topic already started: those stay allowed.
  if public.plan_of(new.user_id) = 'free'
     and not exists (select 1 from public.user_grammar where user_id = new.user_id and topic_id = new.topic_id)
     and (select level::text from public.grammar_topics where id = new.topic_id) not in ('A1', 'A2') then
    raise exception 'plan_required';
  end if;
  return new;
end;
$$;
drop trigger if exists user_grammar_plan on public.user_grammar;
create trigger user_grammar_plan
  before insert on public.user_grammar
  for each row execute function public.enforce_grammar_plan();

-- 3) Duels: the free plan may have 1 open duel it created (not finished, not expired).
create or replace function public.enforce_duel_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.plan_of(new.creator_id) = 'free' and (
       select count(*) from public.duels d
       where d.creator_id = new.creator_id
         and d.opponent_id is not null
         and not (d.creator_finished_at is not null and d.opponent_finished_at is not null)
         and d.created_at > now() - interval '7 days'
     ) >= 1 then
    raise exception 'plan_required_duel';
  end if;
  return new;
end;
$$;
drop trigger if exists duels_plan on public.duels;
create trigger duels_plan
  before insert on public.duels
  for each row execute function public.enforce_duel_plan();

revoke all on function public.enforce_grammar_plan() from public, anon, authenticated;
revoke all on function public.enforce_duel_plan() from public, anon, authenticated;
