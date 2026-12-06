-- Nickname visibility. A player can hide their nickname from other players:
--  * nobody can find them to start a friend duel (same error as an unknown nickname,
--    so a hidden player can't be detected),
--  * they can't play random opponents (that shows their nickname to strangers),
--  * their games are never used as recorded opponents, and recordings already made
--    show "Gizli oyuncu" instead of their nickname,
--  * any future public list (e.g. a leaderboard) must filter on nickname_visible.
-- They can still challenge a friend themselves (they choose who sees it), and
-- duels already started continue.
-- Safe to run more than once.

alter table public.profiles add column if not exists nickname_visible boolean not null default true;
-- Not grantable to users: changed only through set_nickname_visible.

create or replace function public.set_nickname_visible(p_visible boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  update public.profiles set nickname_visible = coalesce(p_visible, true) where id = v_me;
  -- Hiding also stops a search in progress.
  if not coalesce(p_visible, true) then
    perform pg_advisory_xact_lock(hashtext('duel_queue'));
    delete from public.duel_queue where user_id = v_me and duel_id is null;
  end if;
end;
$$;
revoke all on function public.set_nickname_visible(boolean) from public, anon;
grant execute on function public.set_nickname_visible(boolean) to authenticated;

create or replace function public.is_nickname_visible(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select nickname_visible from public.profiles where id = p_user), false);
$$;
revoke all on function public.is_nickname_visible(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Friend duels: hidden players can't be found.
-- ---------------------------------------------------------------------------
create or replace function public.create_duel(p_opponent_nickname text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_opp uuid;
  v_q record;
  v_id uuid;
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  perform public.check_duel_rate(v_me);

  select id into v_opp from public.profiles
  where lower(username) = lower(trim(p_opponent_nickname)) and nickname_visible;
  if v_opp is null then raise exception 'opponent_not_found'; end if;
  if v_opp = v_me then raise exception 'cannot_duel_self'; end if;

  select * into v_q from public.duel_questions();
  perform public.trim_duels(v_me);

  insert into public.duels (creator_id, opponent_id, question_word_ids, option_ids, kind)
  values (v_me, v_opp, v_q.question_ids, v_q.option_ids, 'friend')
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Random opponents: visible players only.
-- ---------------------------------------------------------------------------
create or replace function public.find_random_duel()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_mine public.duel_queue%rowtype;
  v_other uuid;
  v_q record;
  v_id uuid;
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where id = v_me and username is not null) then
    raise exception 'nickname_required';
  end if;
  if not public.is_nickname_visible(v_me) then raise exception 'nickname_hidden'; end if;

  perform pg_advisory_xact_lock(hashtext('duel_queue'));
  delete from public.duel_queue where seen_at < now() - interval '1 minute';

  select * into v_mine from public.duel_queue where user_id = v_me;
  if found and v_mine.duel_id is not null then
    delete from public.duel_queue where user_id = v_me;
    return jsonb_build_object('status', 'matched', 'duel_id', v_mine.duel_id);
  end if;

  select q.user_id into v_other from public.duel_queue q
  join public.profiles p on p.id = q.user_id and p.nickname_visible
  where q.user_id <> v_me and q.duel_id is null and q.seen_at > now() - interval '8 seconds'
  order by q.seen_at
  limit 1;

  if v_other is not null then
    perform public.check_duel_rate(v_me);
    select * into v_q from public.duel_questions();
    perform public.trim_duels(v_me);
    insert into public.duels (creator_id, opponent_id, question_word_ids, option_ids, kind)
    values (v_other, v_me, v_q.question_ids, v_q.option_ids, 'random')
    returning id into v_id;
    update public.duel_queue set duel_id = v_id where user_id = v_other;
    delete from public.duel_queue where user_id = v_me;
    return jsonb_build_object('status', 'matched', 'duel_id', v_id);
  end if;

  insert into public.duel_queue (user_id) values (v_me)
  on conflict (user_id) do update set seen_at = now();
  return jsonb_build_object('status', 'waiting');
end;
$$;

create or replace function public.replay_duel()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_matched uuid;
  v_src record;
  v_id uuid;
begin
  if v_me is null then raise exception 'not_authenticated'; end if;

  v_matched := public.cancel_random_duel();
  if v_matched is not null then return v_matched; end if;

  if not public.is_nickname_visible(v_me) then raise exception 'nickname_hidden'; end if;
  perform public.check_duel_rate(v_me);

  -- A finished side of a real, visible player (never a recording, never mine).
  select s.* into v_src from (
    select creator_id as player, creator_score as score, creator_time_ms as time_ms,
           question_word_ids, option_ids
    from public.duels
    where creator_finished_at is not null and creator_id <> v_me
    union all
    select opponent_id, opponent_score, opponent_time_ms, question_word_ids, option_ids
    from public.duels
    where opponent_finished_at is not null and opponent_id is not null and opponent_id <> v_me
  ) s
  join public.profiles p on p.id = s.player and p.nickname_visible
  order by random()
  limit 1;
  if not found then raise exception 'no_opponent_found'; end if;

  perform public.trim_duels(v_me);
  insert into public.duels (creator_id, opponent_id, ghost_id, kind, question_word_ids, option_ids,
                            opponent_score, opponent_time_ms, opponent_finished_at)
  values (v_me, null, v_src.player, 'replay', v_src.question_word_ids, v_src.option_ids,
          v_src.score, v_src.time_ms, now())
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- my_duels: a recorded player who hid their nickname shows as "Gizli oyuncu".
-- (Players met in a friend or random duel already know each other.)
-- ---------------------------------------------------------------------------
create or replace function public.my_duels(p_duel_id uuid default null)
returns table (
  id uuid,
  created_at timestamptz,
  kind text,
  status text,
  opponent_nickname text,
  question_count int,
  my_finished boolean,
  their_finished boolean,
  my_score smallint,
  my_time_ms int,
  their_score smallint,
  their_time_ms int
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    d.id,
    d.created_at,
    d.kind,
    case
      when d.creator_finished_at is not null and d.opponent_finished_at is not null then 'finished'
      when d.kind <> 'replay' and d.opponent_id is null then 'cancelled'
      when d.created_at < now() - interval '7 days' then 'expired'
      else 'active'
    end,
    case
      when d.kind = 'replay' and p.nickname_visible is not true then 'Gizli oyuncu'
      else coalesce(p.username, p.display_name, 'Eski oyuncu')
    end,
    coalesce(array_length(d.question_word_ids, 1), 0),
    m.my_finished_at is not null,
    m.their_finished_at is not null,
    m.my_score,
    m.my_time_ms,
    case when m.my_finished_at is null then null else m.their_score end,
    case when m.my_finished_at is null then null else m.their_time_ms end
  from public.duels d
  cross join lateral (
    select
      case when d.creator_id = (select auth.uid()) then d.creator_finished_at  else d.opponent_finished_at end as my_finished_at,
      case when d.creator_id = (select auth.uid()) then d.opponent_finished_at else d.creator_finished_at  end as their_finished_at,
      case when d.creator_id = (select auth.uid()) then d.creator_score        else d.opponent_score       end as my_score,
      case when d.creator_id = (select auth.uid()) then d.creator_time_ms      else d.opponent_time_ms     end as my_time_ms,
      case when d.creator_id = (select auth.uid()) then d.opponent_score       else d.creator_score        end as their_score,
      case when d.creator_id = (select auth.uid()) then d.opponent_time_ms     else d.creator_time_ms      end as their_time_ms,
      case when d.creator_id = (select auth.uid()) then coalesce(d.opponent_id, d.ghost_id) else d.creator_id end as other_id
  ) m
  left join public.profiles p on p.id = m.other_id
  where (select auth.uid()) in (d.creator_id, d.opponent_id)
    and (p_duel_id is null or d.id = p_duel_id)
  order by d.created_at desc
  limit 30;
$$;
