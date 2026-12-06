# Helpers for the enrich_*.py files: rich card content for words that already
# exist in the database. Deck membership and the basic fields stay as they are.
#
#   W(english, level_label, ipa, meanings, when, examples, notes=[N(...)])
#   N(title, text=None, items=[(en, tr, ok)])   ok: OK (correct), BAD (wrong), None (neutral)

OK, BAD = True, False


def W(english, level_label, ipa, meanings, when, examples, notes=()):
    return english, dict(
        level_label=level_label, ipa=ipa, meanings=list(meanings), when=when,
        examples=list(examples), notes=list(notes),
    )


def N(title, text=None, items=()):
    return dict(title=title, text=text, items=list(items))


def NW(english, turkish, level, pos, synonyms, level_label, ipa, meanings, when, examples, notes=()):
    """A new word (words_*.py): the basic fields plus its rich card.

    turkish: short meaning used by quizzes and duels · level: CEFR enum (A1..C2)
    pos: part of speech · synonyms: list of English synonyms
    Decks come from decks.py, not from here.
    """
    _, details = W(english, level_label, ipa, meanings, when, examples, notes)
    return english, dict(turkish=turkish, level=level, pos=pos, synonyms=list(synonyms), details=details)
