-- Spaced repetition and grading move into the database, so the web app and the
-- mobile app call the same functions instead of each carrying its own copy.
--
-- Words (unchanged model): a deck's words are shown until the user marks them
-- "Biliyorum"; known words drop out for good. The deck comes back at growing
-- intervals until every word is known, then it is learned and leaves the schedule.
--
-- Grammar: a topic is read section by section (progress = sections_done), then
-- its test schedules the topic for review at the same intervals.

-- ---------------------------------------------------------------------------
-- 1) The review ladder. Stage n waits srs_wait(n) after a completed review.
--    Keep in sync with REVIEW_STEPS in lib/srs.ts (used only for display).
-- ---------------------------------------------------------------------------
create function public.srs_wait(p_stage int)
returns interval
language sql
immutable
set search_path = ''
as $$
  select (array['4 hours', '1 day', '3 days', '7 days', '14 days', '30 days', '60 days']::interval[])
         [least(greatest(coalesce(p_stage, 0), 0), 6) + 1];
$$;

-- ---------------------------------------------------------------------------
-- 2) Words
-- ---------------------------------------------------------------------------

-- Starts a deck. The 3-active-decks limit is the trigger enforce_max_active_decks.
create function public.start_deck(p_deck_id int)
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
  -- Already active: nothing to do. Checked first because the limit trigger runs
  -- before ON CONFLICT and would reject a restart when 3 decks are active.
  if exists (select 1 from public.user_decks where user_id = v_me and deck_id = p_deck_id) then
    return;
  end if;
  insert into public.user_decks (user_id, deck_id) values (v_me, p_deck_id)
  on conflict (user_id, deck_id) do nothing;
end;
$$;

-- Saves one study session: the words marked "Biliyorum" in it.
--  * Every word known  -> the deck is learned and leaves the schedule.
--  * Review was due    -> next stage, next review after srs_wait(stage).
--  * Not due yet       -> extra practice: known words are saved, schedule unchanged.
-- The row is locked, so the same session sent twice can't advance the schedule twice.
create function public.complete_deck_session(p_deck_id int, p_known int[])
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
  if v_due then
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
    'advanced', v_due,
    'stage', v_row.stage,
    'next_review_at', v_row.next_review_at,
    'known_count', cardinality(v_known),
    'word_count', cardinality(v_deck_words)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 3) Grammar
-- ---------------------------------------------------------------------------

-- A topic can now be "in progress" (sections being read) before it has a review
-- time: next_review_at is null until the first test.
alter table public.user_grammar
  alter column next_review_at drop not null,
  alter column next_review_at drop default,
  add column sections_done smallint not null default 0;

-- Marks sections 1..p_section of a topic as read. Never goes backwards.
create function public.complete_grammar_section(p_topic_id int, p_section int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.grammar_topics where id = p_topic_id) then
    raise exception 'topic_not_found';
  end if;

  insert into public.user_grammar (user_id, topic_id, sections_done)
  values (v_me, p_topic_id, greatest(p_section, 0))
  on conflict (user_id, topic_id) do update
    set sections_done = greatest(public.user_grammar.sections_done, excluded.sections_done);

  perform public.touch_streak();
end;
$$;

-- Grades a topic test against the stored exercises and schedules the topic.
--  * 70% or more correct -> next stage. Less -> one stage back, again in 4 hours.
--  * Not due yet         -> graded and counted for the streak, schedule unchanged.
create function public.complete_grammar_test(p_topic_id int, p_answers int[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_ex jsonb;
  v_total int;
  v_correct int := 0;
  v_passed boolean;
  v_row public.user_grammar%rowtype;
  v_stage int;
  i int;
begin
  if v_me is null then raise exception 'not_authenticated'; end if;

  select coalesce(content -> 'exercises', '[]') into v_ex
  from public.grammar_topics where id = p_topic_id;
  if not found then raise exception 'topic_not_found'; end if;

  v_total := jsonb_array_length(v_ex);
  if v_total = 0 or cardinality(p_answers) is distinct from v_total then
    raise exception 'invalid_answers';
  end if;

  for i in 0 .. v_total - 1 loop
    if p_answers[i + 1] = (v_ex -> i ->> 'answer')::int then
      v_correct := v_correct + 1;
    end if;
  end loop;
  v_passed := v_correct::numeric / v_total >= 0.7;

  perform public.touch_streak();

  select * into v_row from public.user_grammar
  where user_id = v_me and topic_id = p_topic_id
  for update;

  if found and v_row.next_review_at > now() then
    return jsonb_build_object(
      'correct', v_correct, 'total', v_total, 'passed', v_passed,
      'scheduled', false, 'next_review_at', v_row.next_review_at
    );
  end if;

  v_stage := coalesce(v_row.stage, 0);
  insert into public.user_grammar (user_id, topic_id, stage, next_review_at, success_count, sections_done)
  values (
    v_me, p_topic_id,
    case when v_passed then least(v_stage + 1, 6) else greatest(v_stage - 1, 0) end,
    now() + case when v_passed then public.srs_wait(v_stage) else public.srs_wait(0) end,
    case when v_passed then 1 else 0 end,
    0
  )
  on conflict (user_id, topic_id) do update
    set stage = excluded.stage,
        next_review_at = excluded.next_review_at,
        success_count = public.user_grammar.success_count + excluded.success_count
  returning * into v_row;

  return jsonb_build_object(
    'correct', v_correct, 'total', v_total, 'passed', v_passed,
    'scheduled', true, 'next_review_at', v_row.next_review_at
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 4) Grants: signed-in users only.
-- ---------------------------------------------------------------------------
revoke all on function public.start_deck(int) from public, anon;
revoke all on function public.complete_deck_session(int, int[]) from public, anon;
revoke all on function public.complete_grammar_section(int, int) from public, anon;
revoke all on function public.complete_grammar_test(int, int[]) from public, anon;
grant execute on function public.start_deck(int) to authenticated;
grant execute on function public.complete_deck_session(int, int[]) to authenticated;
grant execute on function public.complete_grammar_section(int, int) to authenticated;
grant execute on function public.complete_grammar_test(int, int[]) to authenticated;
