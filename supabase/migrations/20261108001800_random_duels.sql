-- Random opponents, still turn-based: no Realtime, no cron.
--
--  * find_random_duel(): the app calls it every few seconds while searching.
--    Players searching at the same time are matched into a new duel (kind
--    'random'); both play the same questions and the result shows when both
--    are done, like a friend duel. The queue is a tiny table; stale entries
--    (app closed while searching) are removed by the next call.
--  * replay_duel(): nobody found. The player gets a real player's recorded
--    game (kind 'replay'): the same questions, that player's score and time.
--    It is shown as recorded, it does not appear in that player's list, and
--    its result goes to separate practice counters (replay_wins ...), not to
--    either player's duel record.
--  * Friend duels are unchanged; the free plan's "1 open duel" applies to them.
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1) Columns
-- ---------------------------------------------------------------------------
alter table public.duels add column if not exists kind text not null default 'friend';
-- The recorded player of a replay (opponent_id stays null: it's not their duel).
alter table public.duels add column if not exists ghost_id uuid references public.profiles (id) on delete set null;
do $$ begin
  alter table public.duels add constraint duels_kind_check check (kind in ('friend', 'random', 'replay'));
exception when duplicate_object then null;
end $$;

alter table public.profiles add column if not exists replay_wins   int not null default 0;
alter table public.profiles add column if not exists replay_losses int not null default 0;
alter table public.profiles add column if not exists replay_draws  int not null default 0;

create table if not exists public.duel_queue (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  duel_id    uuid,                                  -- set when someone matched me
  seen_at    timestamptz not null default now()     -- last poll; stale after a few seconds
);
alter table public.duel_queue enable row level security;  -- no policies: functions only
revoke all on public.duel_queue from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) Shared pieces
-- ---------------------------------------------------------------------------

-- 10 random questions, each with the right word plus 3 words of different
-- meanings, shuffled (the same rules create_duel used).
create or replace function public.duel_questions(out question_ids int[], out option_ids int[])
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_ids int[];
  v_tr text[];
  v_four int[];
  i int;
begin
  question_ids := '{}';
  option_ids := '{}';
  select array_agg(id), array_agg(turkish) into v_ids, v_tr
  from (select id, turkish from public.words order by random() limit 60) s;
  if coalesce(array_length(v_ids, 1), 0) < 14 then raise exception 'not_enough_words'; end if;

  for i in 1 .. 10 loop
    select array_agg(id order by random()) into v_four from (
      select v_ids[i] as id
      union all
      (select id from (
         select distinct on (t) id, t
         from unnest(v_ids[11:], v_tr[11:]) as p(id, t)
         where t <> v_tr[i]
         order by t, random()
       ) d
       order by random() limit 3)
    ) o;
    if array_length(v_four, 1) < 4 then raise exception 'not_enough_words'; end if;
    question_ids := question_ids || v_ids[i];
    option_ids := option_ids || v_four;
  end loop;
end;
$$;

-- Housekeeping instead of a cron job: a player keeps their 20 newest closed duels.
create or replace function public.trim_duels(p_user uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.duels where id in (
    select d.id from public.duels d
    where (d.creator_id = p_user or d.opponent_id = p_user)
      and ((d.creator_finished_at is not null and d.opponent_finished_at is not null)
           or (d.kind <> 'replay' and d.opponent_id is null)
           or d.created_at < now() - interval '7 days')
    order by d.created_at desc
    offset 20
  );
$$;

-- Spam guard shared by every way of creating a duel.
create or replace function public.check_duel_rate(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.duels
      where creator_id = p_user and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too_many_duels';
  end if;
end;
$$;

revoke all on function public.duel_questions() from public, anon, authenticated;
revoke all on function public.trim_duels(uuid) from public, anon, authenticated;
revoke all on function public.check_duel_rate(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) create_duel (friend), now built from the shared pieces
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
  where lower(username) = lower(trim(p_opponent_nickname));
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
-- 4) Matchmaking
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

  -- One matcher at a time: two players can never take the same partner.
  perform pg_advisory_xact_lock(hashtext('duel_queue'));
  delete from public.duel_queue where seen_at < now() - interval '1 minute';

  -- Someone matched me since my last call.
  select * into v_mine from public.duel_queue where user_id = v_me;
  if found and v_mine.duel_id is not null then
    delete from public.duel_queue where user_id = v_me;
    return jsonb_build_object('status', 'matched', 'duel_id', v_mine.duel_id);
  end if;

  -- Someone else still searching (polled in the last few seconds).
  select user_id into v_other from public.duel_queue
  where user_id <> v_me and duel_id is null and seen_at > now() - interval '8 seconds'
  order by seen_at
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

-- Stops searching. Returns a duel if someone matched me in the meantime.
create or replace function public.cancel_random_duel()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_duel uuid;
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  perform pg_advisory_xact_lock(hashtext('duel_queue'));
  delete from public.duel_queue where user_id = v_me returning duel_id into v_duel;
  return v_duel;
end;
$$;

-- Nobody to play with: a real player's recorded game. Also leaves the queue,
-- and returns the live duel instead if someone matched me at the last moment.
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

  perform public.check_duel_rate(v_me);

  -- A finished side of a real player (never a recording, never mine).
  select * into v_src from (
    select creator_id as player, creator_score as score, creator_time_ms as time_ms,
           question_word_ids, option_ids
    from public.duels
    where creator_finished_at is not null and creator_id <> v_me
    union all
    select opponent_id, opponent_score, opponent_time_ms, question_word_ids, option_ids
    from public.duels
    where opponent_finished_at is not null and opponent_id is not null and opponent_id <> v_me
  ) s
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
-- 5) start / submit: a replay has no opponent_id but is not cancelled, and its
--    result goes to the practice counters.
-- ---------------------------------------------------------------------------
create or replace function public.start_duel(p_duel_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_duel public.duels%rowtype;
begin
  select * into v_duel from public.duels where id = p_duel_id for update;
  if not found or v_me is null
     or (v_me is distinct from v_duel.creator_id and v_me is distinct from v_duel.opponent_id) then
    raise exception 'duel_not_found';
  end if;
  if v_duel.kind <> 'replay' and v_duel.opponent_id is null then raise exception 'duel_cancelled'; end if;
  if v_duel.created_at < now() - interval '7 days' then raise exception 'duel_expired'; end if;

  if v_me = v_duel.creator_id then
    if v_duel.creator_finished_at is not null then raise exception 'already_submitted'; end if;
    update public.duels set creator_started_at = coalesce(creator_started_at, now())
    where id = p_duel_id;
  else
    if v_duel.opponent_finished_at is not null then raise exception 'already_submitted'; end if;
    update public.duels set opponent_started_at = coalesce(opponent_started_at, now())
    where id = p_duel_id;
  end if;

  return (
    select jsonb_agg(
             jsonb_build_object(
               'english', coalesce(w.english, '?'),
               'options', (
                 select jsonb_agg(coalesce(o.turkish, '?') order by x.k)
                 from unnest(v_duel.option_ids[(q.i - 1) * 4 + 1 : q.i * 4]) with ordinality as x(oid, k)
                 left join public.words o on o.id = x.oid
               )
             )
             order by q.i)
    from unnest(v_duel.question_word_ids) with ordinality as q(wid, i)
    left join public.words w on w.id = q.wid
  );
end;
$$;

create or replace function public.submit_duel(p_duel_id uuid, p_answers int[])
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_duel public.duels%rowtype;
  v_started timestamptz;
  v_time_ms int;
  v_n int;
  v_score int := 0;
  v_res int;
  i int;
begin
  select * into v_duel from public.duels where id = p_duel_id for update;
  if not found or v_me is null
     or (v_me is distinct from v_duel.creator_id and v_me is distinct from v_duel.opponent_id) then
    raise exception 'duel_not_found';
  end if;
  if v_duel.kind <> 'replay' and v_duel.opponent_id is null then raise exception 'duel_cancelled'; end if;

  if (case when v_me = v_duel.creator_id then v_duel.creator_finished_at
           else v_duel.opponent_finished_at end) is not null then
    raise exception 'already_submitted';
  end if;

  v_started := case when v_me = v_duel.creator_id
                    then v_duel.creator_started_at else v_duel.opponent_started_at end;
  if v_started is null then raise exception 'not_started'; end if;
  v_time_ms := least(extract(epoch from now() - v_started) * 1000, 2147483647)::int;

  v_n := array_length(v_duel.question_word_ids, 1);
  if array_length(p_answers, 1) is distinct from v_n then raise exception 'invalid_answers'; end if;

  for i in 1 .. v_n loop
    if p_answers[i] between 0 and 3
       and v_duel.option_ids[(i - 1) * 4 + p_answers[i] + 1] = v_duel.question_word_ids[i] then
      v_score := v_score + 1;
    end if;
  end loop;

  if v_me = v_duel.creator_id then
    update public.duels
    set creator_score = v_score, creator_time_ms = v_time_ms, creator_finished_at = now()
    where id = p_duel_id
    returning * into v_duel;
  else
    update public.duels
    set opponent_score = v_score, opponent_time_ms = v_time_ms, opponent_finished_at = now()
    where id = p_duel_id
    returning * into v_duel;
  end if;

  -- The row is locked, so only the second player to finish gets here with both done.
  if v_duel.creator_finished_at is not null and v_duel.opponent_finished_at is not null then
    v_res := case when v_duel.creator_score <> v_duel.opponent_score
                  then sign(v_duel.creator_score - v_duel.opponent_score)::int
                  else sign(v_duel.opponent_time_ms - v_duel.creator_time_ms)::int end;
    if v_duel.kind = 'replay' then
      -- Practice: only the live player's practice counters; the recorded player is untouched.
      update public.profiles
      set replay_wins   = replay_wins   + (v_res = 1)::int,
          replay_losses = replay_losses + (v_res = -1)::int,
          replay_draws  = replay_draws  + (v_res = 0)::int
      where id = v_duel.creator_id;
    else
      update public.profiles
      set duel_wins   = duel_wins   + (v_res = 1)::int,
          duel_losses = duel_losses + (v_res = -1)::int,
          duel_draws  = duel_draws  + (v_res = 0)::int
      where id = v_duel.creator_id;
      update public.profiles
      set duel_wins   = duel_wins   + (v_res = -1)::int,
          duel_losses = duel_losses + (v_res = 1)::int,
          duel_draws  = duel_draws  + (v_res = 0)::int
      where id = v_duel.opponent_id;
    end if;
  end if;

  perform public.touch_streak();
  return v_score;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6) my_duels with the kind (return type changes, so drop and create)
-- ---------------------------------------------------------------------------
drop function if exists public.my_duels(uuid);
create function public.my_duels(p_duel_id uuid default null)
returns table (
  id uuid,
  created_at timestamptz,
  kind text,                   -- 'friend' | 'random' | 'replay'
  status text,                 -- 'active' | 'finished' | 'cancelled' | 'expired'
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
    coalesce(p.username, p.display_name, 'Eski oyuncu'),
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

-- ---------------------------------------------------------------------------
-- 7) The free plan's open-duel limit is about friend duels.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_duel_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'friend' and public.plan_of(new.creator_id) = 'free' and (
       select count(*) from public.duels d
       where d.creator_id = new.creator_id
         and d.kind = 'friend'
         and d.opponent_id is not null
         and not (d.creator_finished_at is not null and d.opponent_finished_at is not null)
         and d.created_at > now() - interval '7 days'
     ) >= 1 then
    raise exception 'plan_required_duel';
  end if;
  return new;
end;
$$;

revoke all on function public.find_random_duel() from public, anon;
revoke all on function public.cancel_random_duel() from public, anon;
revoke all on function public.replay_duel() from public, anon;
revoke all on function public.my_duels(uuid) from public, anon;
grant execute on function public.find_random_duel() to authenticated;
grant execute on function public.cancel_random_duel() to authenticated;
grant execute on function public.replay_duel() to authenticated;
grant execute on function public.my_duels(uuid) to authenticated;
