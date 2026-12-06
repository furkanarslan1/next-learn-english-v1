-- Duels, simplified for cost.
--
-- Before: every duel stored its questions as jsonb, plus an answer key in a second
-- table, kept a status column that had to be updated, picked wrong options with a
-- table scan per question, offered a live mode over Realtime, and had no cleanup.
--
-- Now:
--  * One small row per duel: 10 question word ids + 40 option word ids. The right
--    answer is simply the option that equals the question's word id, so there is
--    no answer key to store and nothing secret in the row (it's not readable
--    through the API anyway).
--  * The state is derived, never written: finished (both played), cancelled
--    (opponent deleted their account), expired (older than 7 days). No status
--    updates and no cron job.
--  * Cleanup happens when a duel is created: the player keeps their 20 newest
--    closed duels, older ones are deleted. Totals live on the profile, so deleting
--    old duels loses nothing.
--  * Live mode is gone, so Realtime is not used at all.

-- ---------------------------------------------------------------------------
-- 1) Win / loss / draw counters on the profile, filled from today's duels.
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column duel_wins   int not null default 0,
  add column duel_losses int not null default 0,
  add column duel_draws  int not null default 0;
-- No grant needed: users may only update username/display_name (see 0700).

-- res: 1 = creator won, -1 = opponent won, 0 = draw (same rule as lib/duel.ts).
with results as (
  select creator_id, opponent_id,
         case when creator_score <> opponent_score then sign(creator_score - opponent_score)::int
              else sign(opponent_time_ms - creator_time_ms)::int end as res
  from public.duels
  where creator_finished_at is not null and opponent_finished_at is not null
),
per_player as (
  select creator_id as uid, res from results
  union all
  select opponent_id, -res from results where opponent_id is not null
),
totals as (
  select uid,
         count(*) filter (where res = 1)::int  as w,
         count(*) filter (where res = -1)::int as l,
         count(*) filter (where res = 0)::int  as d
  from per_player group by uid
)
update public.profiles p
set duel_wins = t.w, duel_losses = t.l, duel_draws = t.d
from totals t where p.id = t.uid;

-- ---------------------------------------------------------------------------
-- 2) The new duels table shape.
--    Old rows keep their questions in a format that can't be converted; their
--    results are already counted above, so they are removed.
-- ---------------------------------------------------------------------------
drop function if exists public.my_duels(uuid);
drop function if exists public.start_duel(uuid);
drop function if exists public.submit_duel(uuid, int[]);
drop function if exists public.create_duel(text, int);
drop table if exists public.duel_answer_keys;

delete from public.duels;
alter table public.duels
  drop column questions,
  drop column status,
  add column option_ids int[] not null;   -- 4 per question, in display order
drop type public.duel_status;

-- ---------------------------------------------------------------------------
-- 3) create_duel
-- ---------------------------------------------------------------------------
create function public.create_duel(p_opponent_nickname text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_opp uuid;
  v_ids int[];
  v_tr text[];
  v_four int[];
  v_questions int[] := '{}';
  v_options int[] := '{}';
  v_id uuid;
  i int;
begin
  if v_me is null then raise exception 'not_authenticated'; end if;

  -- Spam guard. Uses duels_creator_idx (creator_id, created_at desc).
  if (select count(*) from public.duels
      where creator_id = v_me and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too_many_duels';
  end if;

  select id into v_opp from public.profiles
  where lower(username) = lower(trim(p_opponent_nickname));
  if v_opp is null then raise exception 'opponent_not_found'; end if;
  if v_opp = v_me then raise exception 'cannot_duel_self'; end if;

  -- One pass over words: the first 10 are the questions, the other 50 are the
  -- pool for the wrong options.
  select array_agg(id), array_agg(turkish) into v_ids, v_tr
  from (select id, turkish from public.words order by random() limit 60) s;
  if coalesce(array_length(v_ids, 1), 0) < 14 then raise exception 'not_enough_words'; end if;

  for i in 1 .. 10 loop
    -- The right word plus 3 words with different meanings (and different from
    -- each other), shuffled.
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

    v_questions := v_questions || v_ids[i];
    v_options := v_options || v_four;
  end loop;

  -- Housekeeping instead of a cron job: keep only my 20 newest closed duels.
  delete from public.duels where id in (
    select d.id from public.duels d
    where (d.creator_id = v_me or d.opponent_id = v_me)
      and ((d.creator_finished_at is not null and d.opponent_finished_at is not null)
           or d.opponent_id is null
           or d.created_at < now() - interval '7 days')
    order by d.created_at desc
    offset 20
  );

  insert into public.duels (creator_id, opponent_id, question_word_ids, option_ids)
  values (v_me, v_opp, v_questions, v_options)
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4) start_duel: stamps my start time once and returns the questions.
--    Calling it again (page refresh) returns the same questions, clock running.
-- ---------------------------------------------------------------------------
create function public.start_duel(p_duel_id uuid)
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
  if v_duel.opponent_id is null then raise exception 'duel_cancelled'; end if;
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

  -- [{ english, options: [4 Turkish meanings] }], built from the word ids.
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

-- ---------------------------------------------------------------------------
-- 5) submit_duel: grades on the server, measures time on the server, counts the
--    result once when the second player finishes, and counts the day for the
--    streak. One call from the app.
-- ---------------------------------------------------------------------------
create function public.submit_duel(p_duel_id uuid, p_answers int[])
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
  if v_duel.opponent_id is null then raise exception 'duel_cancelled'; end if;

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

  -- Answer i is an option index 0..3; it is right when that option is the
  -- question's own word.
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

  perform public.touch_streak();
  return v_score;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6) my_duels: my latest duels (or one duel) with a derived status.
--    The other player's score is hidden until I have finished too.
-- ---------------------------------------------------------------------------
create function public.my_duels(p_duel_id uuid default null)
returns table (
  id uuid,
  created_at timestamptz,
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
    case
      when d.creator_finished_at is not null and d.opponent_finished_at is not null then 'finished'
      when d.opponent_id is null then 'cancelled'
      when d.created_at < now() - interval '7 days' then 'expired'
      else 'active'
    end,
    coalesce(p.username, p.display_name, '?'),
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
      case when d.creator_id = (select auth.uid()) then d.opponent_id          else d.creator_id           end as other_id
  ) m
  left join public.profiles p on p.id = m.other_id
  where (select auth.uid()) in (d.creator_id, d.opponent_id)
    and (p_duel_id is null or d.id = p_duel_id)
  order by d.created_at desc
  limit 30;
$$;

-- Only signed-in users may call these.
revoke all on function public.create_duel(text) from public, anon;
revoke all on function public.start_duel(uuid) from public, anon;
revoke all on function public.submit_duel(uuid, int[]) from public, anon;
revoke all on function public.my_duels(uuid) from public, anon;
grant execute on function public.create_duel(text) to authenticated;
grant execute on function public.start_duel(uuid) to authenticated;
grant execute on function public.submit_duel(uuid, int[]) to authenticated;
grant execute on function public.my_duels(uuid) to authenticated;
