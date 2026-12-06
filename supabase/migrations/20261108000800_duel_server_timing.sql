-- 1) Duel time is measured on the server.
--    Before: the client sent its own time (p_time_ms), so anyone could send 0 and win
--    every tie. The questions were also readable before pressing "Başla", so a player
--    could read them first and only then start the clock.
--    Now: start_duel() hands out the questions and stamps the start time once;
--    submit_duel() computes the time itself.
alter table public.duels
  add column creator_started_at  timestamptz,
  add column opponent_started_at timestamptz;

-- Nothing in the app reads the table directly any more (my_duels and start_duel are
-- security definer), so the questions can only be fetched through start_duel().
revoke select on public.duels from authenticated, anon;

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
  if not found or v_me is null or v_me not in (v_duel.creator_id, v_duel.opponent_id) then
    raise exception 'duel_not_found';
  end if;

  if v_me = v_duel.creator_id then
    if v_duel.creator_finished_at is not null then raise exception 'already_submitted'; end if;
    update public.duels set creator_started_at = coalesce(creator_started_at, now())
    where id = p_duel_id;
  else
    if v_duel.opponent_finished_at is not null then raise exception 'already_submitted'; end if;
    update public.duels set opponent_started_at = coalesce(opponent_started_at, now())
    where id = p_duel_id;
  end if;

  return v_duel.questions;
end;
$$;

drop function public.submit_duel(uuid, int[], int);

create function public.submit_duel(p_duel_id uuid, p_answers int[])
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_duel public.duels%rowtype;
  v_key smallint[];
  v_score int := 0;
  v_started timestamptz;
  v_time_ms int;
  i int;
begin
  select * into v_duel from public.duels where id = p_duel_id for update;
  if not found or v_me is null or v_me not in (v_duel.creator_id, v_duel.opponent_id) then
    raise exception 'duel_not_found';
  end if;

  v_started := case when v_me = v_duel.creator_id
                    then v_duel.creator_started_at else v_duel.opponent_started_at end;
  if v_started is null then raise exception 'not_started'; end if;
  v_time_ms := least(extract(epoch from now() - v_started) * 1000, 2147483647)::int;

  select correct into v_key from public.duel_answer_keys where duel_id = p_duel_id;
  if array_length(p_answers, 1) is distinct from array_length(v_key, 1) then
    raise exception 'invalid_answers';
  end if;

  for i in 1 .. array_length(v_key, 1) loop
    if p_answers[i] = v_key[i] then v_score := v_score + 1; end if;
  end loop;

  if v_me = v_duel.creator_id then
    if v_duel.creator_finished_at is not null then raise exception 'already_submitted'; end if;
    update public.duels
    set creator_score = v_score, creator_time_ms = v_time_ms, creator_finished_at = now()
    where id = p_duel_id;
  else
    if v_duel.opponent_finished_at is not null then raise exception 'already_submitted'; end if;
    update public.duels
    set opponent_score = v_score, opponent_time_ms = v_time_ms, opponent_finished_at = now()
    where id = p_duel_id;
  end if;

  update public.duels set status = 'finished'
  where id = p_duel_id and creator_finished_at is not null and opponent_finished_at is not null;

  return v_score;
end;
$$;

revoke all on function public.start_duel(uuid) from public, anon;
revoke all on function public.submit_duel(uuid, int[]) from public, anon;
grant execute on function public.start_duel(uuid) to authenticated;
grant execute on function public.submit_duel(uuid, int[]) to authenticated;

-- 2) At most 3 active decks, enforced in the database too.
--    The app checked the count and then inserted in two steps, so a double tap
--    (or a direct API call) could start a 4th deck. Keep in sync with MAX_ACTIVE_DECKS.
create function public.enforce_max_active_decks()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if (select count(*) from public.user_decks where user_id = new.user_id) >= 3 then
    raise exception 'max_active_decks';
  end if;
  return new;
end;
$$;

create trigger user_decks_max_active
  before insert on public.user_decks
  for each row execute function public.enforce_max_active_decks();
