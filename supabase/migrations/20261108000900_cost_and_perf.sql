-- Cost and performance pass.

-- 1) Shared content is readable without a session.
--    Words, decks and grammar topics are the same for every user, so the app caches
--    them on the server (`use cache` in lib/content.ts). A cached function can't read
--    cookies, so it queries with the publishable key and no user: the anon role.
--    Nothing here is private: every signed-in user could already read all of it.
create policy "words are public"          on public.words          for select to anon using (true);
create policy "decks are public"          on public.decks          for select to anon using (true);
create policy "deck_words are public"     on public.deck_words     for select to anon using (true);
create policy "grammar_topics are public" on public.grammar_topics for select to anon using (true);

-- 2) Indexes nothing reads. Every query on user_decks / user_grammar filters by
--    user_id only, which the primary key already covers; words are never filtered
--    by level. Each index still costs a write on every insert/update.
drop index if exists public.user_decks_due_idx;
drop index if exists public.user_grammar_due_idx;
drop index if exists public.words_level_idx;
