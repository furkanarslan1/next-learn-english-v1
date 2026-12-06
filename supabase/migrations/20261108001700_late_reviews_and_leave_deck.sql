-- 1) Late reviews no longer count as on time.
--    A deck at stage n (n >= 1) was scheduled srs_wait(n - 1) after its last
--    review. Done later than that interval again (so more than twice the planned
--    gap), the words are probably forgotten: the deck goes one step back and comes
--    again after that step's short wait, instead of moving on to a longer one.
-- 2) Leaving a deck. leave_deck moves the row to paused_decks, freeing a slot;
--    start_deck brings it back with its known words, stage and review time.
-- 3) Progress tables are written only through these functions (security definer).
--    The API could still insert/update/delete them directly; that is closed.
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1) complete_deck_session with the late-review rule
-- ---------------------------------------------------------------------------
create or replace function public.complete_deck_session(p_deck_id int, p_known int[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_row public.user_decks%rowtype;
  v_deck_words int[];
  v_known int[];
  v_due boolean;
  v_lapsed boolean;
  v_stage smallint;
begin
  if v_me is null then raise exception 'not_authenticated'; end if;

  select * into v_row from public.user_decks
  where user_id = v_me and deck_id = p_deck_id
  for update;
  if not found then raise exception 'deck_not_active'; end if;

  select coalesce(array_agg(word_id), '{}') into v_deck_words
  from public.deck_words where deck_id = p_deck_id;

  -- Only words of this deck count.
  v_known := array(
    select distinct x from unnest(v_row.known_word_ids || coalesce(p_known, '{}')) x
    where x = any(v_deck_words)
  );

  perform public.touch_streak();

  if v_deck_words <@ v_known then
    perform public.learn_deck(p_deck_id);
    return jsonb_build_object('learned', true);
  end if;

  v_due := v_row.next_review_at <= now();
  v_lapsed := v_due and v_row.stage >= 1
              and now() - v_row.next_review_at > public.srs_wait(v_row.stage - 1);

  if v_lapsed then
    -- One step back (never below the first step), again after that step's wait.
    v_stage := greatest(v_row.stage - 1, 1);
    update public.user_decks
    set known_word_ids = v_known,
        stage = v_stage,
        next_review_at = now() + public.srs_wait(v_stage - 1)
    where user_id = v_me and deck_id = p_deck_id
    returning * into v_row;
  elsif v_due then
    -- On the right-hand side, stage is still the old value.
    update public.user_decks
    set known_word_ids = v_known,
        stage = least(stage + 1, 6),
        next_review_at = now() + public.srs_wait(stage),
        success_count = success_count + 1
    where user_id = v_me and deck_id = p_deck_id
    returning * into v_row;
  else
    update public.user_decks
    set known_word_ids = v_known
    where user_id = v_me and deck_id = p_deck_id
    returning * into v_row;
  end if;

  return jsonb_build_object(
    'learned', false,
    'advanced', v_due and not v_lapsed,
    'lapsed', v_lapsed,
    'stage', v_row.stage,
    'next_review_at', v_row.next_review_at,
    'known_count', cardinality(v_known),
    'word_count', cardinality(v_deck_words)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 2) Paused decks
-- ---------------------------------------------------------------------------
create table if not exists public.paused_decks (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  deck_id        int  not null references public.decks (id) on delete cascade,
  stage          smallint not null,
  next_review_at timestamptz not null,
  success_count  smallint not null,
  known_word_ids int[] not null,
  started_at     timestamptz not null,
  paused_at      timestamptz not null default now(),
  primary key (user_id, deck_id)
);
alter table public.paused_decks enable row level security;
drop policy if exists "own paused_decks select" on public.paused_decks;
create policy "own paused_decks select" on public.paused_decks for select to authenticated
  using ((select auth.uid()) = user_id);
revoke insert, update, delete, truncate on public.paused_decks from anon, authenticated;

create or replace function public.leave_deck(p_deck_id int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null then raise exception 'not_authenticated'; end if;

  insert into public.paused_decks (user_id, deck_id, stage, next_review_at, success_count, known_word_ids, started_at)
  select user_id, deck_id, stage, next_review_at, success_count, known_word_ids, started_at
  from public.user_decks
  where user_id = v_me and deck_id = p_deck_id
  on conflict (user_id, deck_id) do update
    set stage = excluded.stage,
        next_review_at = excluded.next_review_at,
        success_count = excluded.success_count,
        known_word_ids = excluded.known_word_ids,
        started_at = excluded.started_at,
        paused_at = now();
  if not found then raise exception 'deck_not_active'; end if;

  delete from public.user_decks where user_id = v_me and deck_id = p_deck_id;
end;
$$;
revoke all on function public.leave_deck(int) from public, anon;
grant execute on function public.leave_deck(int) to authenticated;

-- start_deck resumes a paused deck (the active-deck limit still applies).
create or replace function public.start_deck(p_deck_id int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.decks where id = p_deck_id) then
    raise exception 'deck_not_found';
  end if;
  if exists (select 1 from public.profiles
             where id = v_me and p_deck_id = any(learned_deck_ids)) then
    raise exception 'deck_learned';
  end if;
  -- Already active: nothing to do.
  if exists (select 1 from public.user_decks where user_id = v_me and deck_id = p_deck_id) then
    return;
  end if;

  -- Paused: back with its progress. A review time that passed while paused
  -- makes it due now, and the late-review rule above applies.
  if exists (select 1 from public.paused_decks where user_id = v_me and deck_id = p_deck_id) then
    insert into public.user_decks (user_id, deck_id, stage, next_review_at, success_count, known_word_ids, started_at)
    select user_id, deck_id, stage, next_review_at, success_count, known_word_ids, started_at
    from public.paused_decks
    where user_id = v_me and deck_id = p_deck_id;
    delete from public.paused_decks where user_id = v_me and deck_id = p_deck_id;
    return;
  end if;

  insert into public.user_decks (user_id, deck_id) values (v_me, p_deck_id)
  on conflict (user_id, deck_id) do nothing;
end;
$$;

-- A deck learned by any route has no paused copy left behind.
create or replace function public.learn_deck(p_deck_id int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_words int[];
begin
  select coalesce(array_agg(word_id), '{}') into v_words
  from public.deck_words where deck_id = p_deck_id;

  update public.profiles
  set learned_deck_ids = array(select distinct unnest(learned_deck_ids || p_deck_id)),
      learned_word_ids = array(select distinct unnest(learned_word_ids || v_words))
  where id = (select auth.uid());

  delete from public.user_decks
  where user_id = (select auth.uid()) and deck_id = p_deck_id;
  delete from public.paused_decks
  where user_id = (select auth.uid()) and deck_id = p_deck_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3) Progress is written only by the functions above.
-- ---------------------------------------------------------------------------
revoke insert, update, delete, truncate on public.user_decks from anon, authenticated;
revoke insert, update, delete, truncate on public.user_grammar from anon, authenticated;
