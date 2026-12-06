# The full deck list: Turkish titles, grouped by meaning, ordered by level.
# `python3 supabase/content/build_decks.py <migration>` turns it into a migration
# that rebuilds the decks and carries user progress over word by word.
#
# Every word in the database must appear in exactly one deck.

DECKS = [
    # A1–A2
    ("A1", "Günlük Hayat", ["house", "friend", "water", "book", "eat"]),
    ("A1", "Temel Fiiller", ["go", "want", "help", "buy", "open"]),
    ("A2", "Seyahat", ["ticket", "passport", "luggage", "arrive", "delay"]),
    # B1
    ("B1", "Zarflar · Sıklık ve Zaman", ["currently", "recently", "frequently", "rarely", "immediately"]),
    ("B1", "Zarflar · Görüş ve Kesinlik", ["probably", "definitely", "obviously", "apparently", "unfortunately"]),
    ("B1", "Zarflar · Derece ve Sonuç", ["nearly", "hardly", "actually", "eventually", "otherwise"]),
    ("B1", "Edatlar · Yer ve Yön", ["among", "towards", "opposite", "within", "throughout"]),
    ("B1", "Edatlar · Zıtlık ve Seçim", ["despite", "instead of", "except", "besides", "according to"]),
    ("B1", "Sıfatlar · Kişilik", ["ambitious", "generous", "curious", "confident", "reliable"]),
    ("B1", "Sıfatlar · Duygular", ["disappointed", "grateful", "embarrassed", "anxious", "patient"]),
    ("B1", "Fiiller · Gelişim ve Değişim", ["improve", "increase", "reduce", "achieve", "suggest"]),
    ("B1", "Fiiller · Günlük Kullanım", ["consider", "provide", "require", "avoid", "manage to"]),
    ("B1", "İsimler · Hedef ve Fırsat", ["goal", "opportunity", "advantage", "drawback", "dilemma"]),
    ("B1", "Phrasal Verbs · Günlük 1", ["check out", "get off", "give back", "go over", "go up"]),
    ("B1", "Phrasal Verbs · Günlük 2", ["join in", "look out", "move on", "pay back", "put away"]),
    ("B1", "Phrasal Verbs · Günlük 3", ["slow down", "stay up", "throw up", "turn into", "warm up"]),
    # B2
    ("B2", "Bağlaçlar · Ek Bilgi", ["moreover", "furthermore", "as well as", "in addition to", "likewise"]),
    ("B2", "Bağlaçlar · Zıtlık", ["however", "nevertheless", "even so", "whereas", "in contrast to"]),
    ("B2", "Bağlaçlar · Sebep ve Sonuç", ["therefore", "due to", "thanks to", "owing to", "hence"]),
    ("B2", "Bağlaçlar · Zaman", ["meanwhile", "in the meantime", "afterwards", "in the end", "at the end of"]),
    ("B2", "Bağlaçlar · İkili Yapılar", ["both … and", "either … or", "neither … nor", "not only … but also", "hardly … when"]),
    ("B2", "Koşul Kalıpları 1", ["in case", "in case of", "as long as", "providing that", "only if"]),
    ("B2", "Koşul Kalıpları 2", ["even if", "except if", "but for", "what if", "suppose"]),
    ("B2", "Koşul Kalıpları 3", ["assuming that", "given that", "if so", "if not", "or else"]),
    ("B2", "Karşılaştırma Kalıpları", ["twice as … as", "half as … as", "as much as", "just as", "that of"]),
    ("B2", "Amaç ve Yöntem", ["so that", "with a view to", "for fear that", "by means of", "thereby"]),
    ("B2", "Günlük Kalıplar", ["would rather", "might as well", "as usual", "by the way", "as if"]),
    ("B2", "Ölçü ve Kapsam", ["as far as", "to some degree", "by no means", "in any case", "considering"]),
    ("B2", "Edatlar · Yer ve Hareket", ["beyond", "beneath", "alongside", "via", "upon"]),
    ("B2", "Edatlar · Geçiş ve Yön", ["through", "across", "along", "against", "amid"]),
    ("B2", "Edatlar · Konu ve İlgi", ["regarding", "concerning", "with regard to", "as for", "in terms of"]),
    ("B2", "Edatlar · Zıtlık ve İstisna", ["unlike", "apart from", "contrary to", "regardless of", "notwithstanding"]),
    ("B2", "Zarflar · Derece", ["gradually", "entirely", "merely", "relatively", "rather"]),
    ("B2", "Vurgu ve Açıklama", ["deliberately", "notably", "in particular", "in fact", "in other words"]),
    ("B2", "Sıfatlar · Önem ve Netlik", ["essential", "significant", "obvious", "ambiguous", "profound"]),
    ("B2", "Sıfatlar · Değerlendirme", ["accurate", "reasonable", "suitable", "efficient", "flexible"]),
    ("B2", "Sıfatlar · Zaman ve Kalıcılık", ["ancient", "temporary", "permanent", "obsolete", "rare"]),
    ("B2", "Sıfatlar · İzlenim", ["impressive", "challenging", "familiar", "various"]),
    ("B2", "Resmî Dil", ["on behalf of", "prior to", "such as", "to summarize", "endeavor"]),
    ("B2", "Phrasal Verbs · take", ["take off", "take in", "take on", "take out", "take over"]),
    ("B2", "İş Dünyası Fiilleri", ["branch out", "take stock", "catch up", "zero in on", "weather"]),
    ("B2", "Phrasal Verbs · İleri 1", ["blow up", "deal with", "die out", "fit in", "hold back"]),
    ("B2", "Phrasal Verbs · İleri 2", ["look back on", "put forward", "run over", "settle down", "talk into"]),
    ("B2", "Phrasal Verbs · turn, touch, make", ["turn up", "turn down", "touch on", "make up"]),
    # C1
    ("C1", "Akademik Fiiller 1", ["advocate", "scrutinize", "exacerbate", "undermine", "alleviate"]),
    ("C1", "Akademik Fiiller 2", ["foster", "comprehend", "diminish", "contemplate", "circumvent"]),
    ("C1", "Akademik Sıfatlar", ["meticulous", "ubiquitous", "inevitable", "resilient"]),
    ("C1", "Bağlaçlar · Gerekçe", ["seeing that", "on the grounds that", "in as much as", "on account of", "in view of"]),
    ("C1", "Bağlaçlar · Buna Rağmen", ["all the same", "but even so", "after all", "for all", "whilst"]),
]
