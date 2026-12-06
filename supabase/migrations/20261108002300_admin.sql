-- Admin: adds, edits and deletes words and decks from the web admin panel.
--  * An admin is a signed-in user whose e-mail is in admin_emails AND confirmed
--    (so nobody can claim the address by signing up with it first).
--  * Every write goes through the functions below; the tables stay read-only
--    for users.
--  * A word can't be added twice (same English text, case ignored): the admin
--    gets "word_exists:<id>" and is sent to edit that word instead.
--  * Every word stays in exactly one deck.
--  * A word used in a running duel can't be deleted; a deck must be empty to be
--    deleted. Recorded opponents never reuse a game whose words were deleted.
-- Safe to run more than once.

create table if not exists public.admin_emails (email text primary key);
alter table public.admin_emails enable row level security; -- no policies: unreadable through the API
revoke all on public.admin_emails from public, anon, authenticated;
-- Admins are added by hand in the SQL Editor (kept out of the repository):
--   insert into public.admin_emails (email) values ('...') on conflict do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    join public.admin_emails a on lower(a.email) = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
end;
$$;
revoke all on function public.require_admin() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Words
-- ---------------------------------------------------------------------------
-- p_word: {english, turkish, part_of_speech, level, synonyms[], details{...}}
-- p_id null = new word. Returns the word id.
create or replace function public.admin_save_word(p_id int, p_word jsonb, p_deck_id int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_english text := btrim(regexp_replace(coalesce(p_word ->> 'english', ''), '\s+', ' ', 'g'));
  v_turkish text := btrim(coalesce(p_word ->> 'turkish', ''));
  v_details jsonb := p_word -> 'details';
  v_level public.cefr_level;
  v_other int;
  v_id int;
begin
  perform public.require_admin();
  if v_english = '' or v_turkish = '' then raise exception 'word_required'; end if;
  if (p_word ->> 'level') not in ('A1','A2','B1','B2','C1','C2') then raise exception 'bad_level'; end if;
  v_level := (p_word ->> 'level')::public.cefr_level;
  if v_details is not null and jsonb_typeof(v_details) <> 'object' then raise exception 'bad_details'; end if;
  if p_deck_id is null or not exists (select 1 from public.decks where id = p_deck_id) then
    raise exception 'deck_required';
  end if;

  perform pg_advisory_xact_lock(hashtext('admin_words'));
  select id into v_other from public.words
  where lower(english) = lower(v_english) and id is distinct from p_id
  order by id limit 1;
  if v_other is not null then raise exception 'word_exists:%', v_other; end if;

  if p_id is null then
    insert into public.words (english, turkish, part_of_speech, level, synonyms, details,
                              example_en, example_tr, usage_note)
    values (v_english, v_turkish, nullif(btrim(coalesce(p_word ->> 'part_of_speech', '')), ''), v_level,
            coalesce(array(select jsonb_array_elements_text(p_word -> 'synonyms')), '{}'),
            v_details,
            v_details #>> '{examples,0,en}', v_details #>> '{examples,0,tr}', v_details ->> 'when')
    returning id into v_id;
  else
    update public.words
    set english = v_english, turkish = v_turkish,
        part_of_speech = nullif(btrim(coalesce(p_word ->> 'part_of_speech', '')), ''),
        level = v_level,
        synonyms = coalesce(array(select jsonb_array_elements_text(p_word -> 'synonyms')), '{}'),
        details = v_details,
        example_en = v_details #>> '{examples,0,en}', example_tr = v_details #>> '{examples,0,tr}',
        usage_note = v_details ->> 'when'
    where id = p_id
    returning id into v_id;
    if v_id is null then raise exception 'word_not_found'; end if;
  end if;

  -- Exactly one deck: keep the position when the deck did not change.
  if not exists (select 1 from public.deck_words where word_id = v_id and deck_id = p_deck_id) then
    delete from public.deck_words where word_id = v_id;
    insert into public.deck_words (deck_id, word_id, position)
    values (p_deck_id, v_id,
            (select coalesce(max(position), 0) + 1 from public.deck_words where deck_id = p_deck_id));
  end if;
  return v_id;
end;
$$;
revoke all on function public.admin_save_word(int, jsonb, int) from public, anon;
grant execute on function public.admin_save_word(int, jsonb, int) to authenticated;

create or replace function public.admin_delete_word(p_id int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if exists (
    select 1 from public.duels d
    where (p_id = any(d.question_word_ids) or p_id = any(d.option_ids))
      and (d.creator_finished_at is null or d.opponent_finished_at is null)
      and d.created_at > now() - interval '7 days'
  ) then
    raise exception 'word_in_use';
  end if;

  delete from public.words where id = p_id; -- deck_words go with it
  update public.profiles set learned_word_ids = array_remove(learned_word_ids, p_id)
  where p_id = any(learned_word_ids);
  update public.user_decks set known_word_ids = array_remove(known_word_ids, p_id)
  where p_id = any(known_word_ids);
  update public.paused_decks set known_word_ids = array_remove(known_word_ids, p_id)
  where p_id = any(known_word_ids);
end;
$$;
revoke all on function public.admin_delete_word(int) from public, anon;
grant execute on function public.admin_delete_word(int) to authenticated;

-- ---------------------------------------------------------------------------
-- Decks
-- ---------------------------------------------------------------------------
create or replace function public.admin_save_deck(p_id int, p_title text, p_level text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text := btrim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));
  v_id int;
begin
  perform public.require_admin();
  if v_title = '' then raise exception 'title_required'; end if;
  if p_level not in ('A1','A2','B1','B2','C1','C2') then raise exception 'bad_level'; end if;
  perform pg_advisory_xact_lock(hashtext('admin_decks'));
  if exists (select 1 from public.decks where lower(title) = lower(v_title) and id is distinct from p_id) then
    raise exception 'deck_exists';
  end if;

  if p_id is null then
    insert into public.decks (title, category, level, position)
    values (v_title, 'general', p_level::public.cefr_level,
            (select coalesce(max(position), 0) + 1 from public.decks where level = p_level::public.cefr_level))
    returning id into v_id;
  else
    update public.decks
    set title = v_title,
        position = case when level = p_level::public.cefr_level then position
                        else (select coalesce(max(position), 0) + 1 from public.decks where level = p_level::public.cefr_level) end,
        level = p_level::public.cefr_level
    where id = p_id
    returning id into v_id;
    if v_id is null then raise exception 'deck_not_found'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.admin_save_deck(int, text, text) from public, anon;
grant execute on function public.admin_save_deck(int, text, text) to authenticated;

create or replace function public.admin_delete_deck(p_id int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if exists (select 1 from public.deck_words where deck_id = p_id) then raise exception 'deck_not_empty'; end if;
  delete from public.decks where id = p_id; -- user_decks and paused_decks go with it
  update public.profiles set learned_deck_ids = array_remove(learned_deck_ids, p_id)
  where p_id = any(learned_deck_ids);
end;
$$;
revoke all on function public.admin_delete_deck(int) from public, anon;
grant execute on function public.admin_delete_deck(int) to authenticated;

-- ---------------------------------------------------------------------------
-- Recorded opponents: skip games with a deleted word.
-- (Same as 20261108001900 plus the "all words still exist" check.)
-- ---------------------------------------------------------------------------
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
  where not exists (
    select 1 from unnest(s.question_word_ids || s.option_ids) x(wid)
    where not exists (select 1 from public.words w where w.id = x.wid)
  )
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
