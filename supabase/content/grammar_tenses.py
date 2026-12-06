#!/usr/bin/env python3
"""The tenses that had no topic of their own. Writes a migration:

    python3 supabase/content/grammar_tenses.py 20261108002200_tenses
"""
import json, pathlib, sys

def ex(en, tr): return {"en": en, "tr": tr}
def q(sentence, options, answer, explanation):
    return {"sentence": sentence, "options": options, "answer": answer, "explanation": explanation}

TOPICS = [
 ("past-continuous", "Past Continuous", "A2", 3, {
  "summary": "Geçmişte belli bir anda devam etmekte olan eylemleri anlatır: \"-yordu\".",
  "rules": [
   {"title": "Yapı", "text": "özne + was / were + fiil-ing"},
   {"title": "was / were", "text": "I / he / she / it ile was, you / we / they ile were kullanılır."},
   {"title": "when / while", "text": "Uzun süren eylem Past Continuous, onu bölen kısa eylem Past Simple olur."}],
  "forms": [
   {"label": "Olumlu", "formula": "özne + was / were + V-ing", "examples": [ex("I was watching TV at 8 pm.", "Akşam 8'de televizyon izliyordum."), ex("They were playing football.", "Futbol oynuyorlardı.")]},
   {"label": "Olumsuz", "formula": "özne + wasn't / weren't + V-ing", "examples": [ex("She wasn't sleeping.", "Uyumuyordu."), ex("We weren't listening.", "Dinlemiyorduk.")]},
   {"label": "Soru", "formula": "Was / Were + özne + V-ing ...?", "examples": [ex("What were you doing yesterday at 5?", "Dün saat 5'te ne yapıyordun?"), ex("Was it raining?", "Yağmur yağıyor muydu?")]}],
  "signals": ["while", "when", "at 8 pm yesterday", "at that moment", "all day yesterday"],
  "notes": ["I was cooking when the phone rang. = Yemek yapıyordum, telefon çaldı (kısa eylem araya girdi).",
            "While I was studying, my brother was playing games. = İki uzun eylem aynı anda sürüyordu.",
            "know, like, want gibi durum fiilleri -ing almaz: I knew the answer (I was knowing değil)."],
  "exercises": [
   q("I ___ a shower when you called.", ["was having", "had", "am having"], 0, "Araya giren kısa eylemden (called) önce süren eylem: was + V-ing."),
   q("They ___ TV at 9 o'clock last night.", ["was watching", "were watching", "watched"], 1, "they ile were + V-ing kullanılır."),
   q("While she was cooking, the lights ___ out.", ["were going", "went", "was going"], 1, "Süren eylemi bölen kısa olay Past Simple olur: went."),
   q("___ you sleeping when I came in?", ["Did", "Were", "Was"], 1, "you ile soru: Were you + V-ing?"),
   q("He ___ listening, so he didn't hear the question.", ["wasn't", "weren't", "didn't"], 0, "he ile olumsuz: wasn't + V-ing.")]}),
 ("present-perfect-continuous", "Present Perfect Continuous", "B1", 8, {
  "summary": "Geçmişte başlayıp hâlâ süren ya da az önce biten ve etkisi görülen eylemleri, sürenin uzunluğunu vurgulayarak anlatır.",
  "rules": [
   {"title": "Yapı", "text": "özne + have / has + been + fiil-ing"},
   {"title": "Süre vurgusu", "text": "\"Ne kadar zamandır?\" sorusunun cevabıdır: for / since ile çok kullanılır."},
   {"title": "Görünen sonuç", "text": "Az önce biten bir eylemin izi görülüyorsa kullanılır: You're wet. Have you been running?"}],
  "forms": [
   {"label": "Olumlu", "formula": "özne + have / has + been + V-ing", "examples": [ex("I have been learning English for two years.", "İki yıldır İngilizce öğreniyorum."), ex("She has been working here since May.", "Mayıstan beri burada çalışıyor.")]},
   {"label": "Olumsuz", "formula": "özne + haven't / hasn't + been + V-ing", "examples": [ex("I haven't been sleeping well lately.", "Son zamanlarda iyi uyuyamıyorum."), ex("He hasn't been feeling well.", "Kendini iyi hissetmiyor.")]},
   {"label": "Soru", "formula": "Have / Has + özne + been + V-ing ...?", "examples": [ex("How long have you been waiting?", "Ne kadar zamandır bekliyorsun?"), ex("Has it been raining?", "Yağmur mu yağıyordu?")]}],
  "signals": ["for", "since", "how long", "all day", "lately", "recently"],
  "notes": ["Present Perfect sonucu / miktarı, Continuous süreci vurgular: I've read 3 books. / I've been reading all day.",
            "Durum fiilleri (know, like, have = sahip olmak) continuous olmaz: I've known him for years.",
            "Türkçede çoğu zaman şimdiki zamanla çevrilir: \"İki saattir bekliyorum.\""],
  "exercises": [
   q("I ___ for you for an hour!", ["have been waiting", "am waiting", "waited"], 0, "Geçmişte başlayıp hâlâ süren eylem + for: have been + V-ing."),
   q("She ___ here since 2020.", ["has been working", "have been working", "is working"], 0, "she ile has been + V-ing; since başlangıç noktası verir."),
   q("How long ___ you been studying?", ["are", "have", "did"], 1, "Soru: How long have you been + V-ing?"),
   q("Your eyes are red. ___ you been crying?", ["Were", "Have", "Did"], 1, "Görünen sonuç (kırmızı göz) → Have you been crying?"),
   q("I've ___ him for ten years.", ["been knowing", "known", "knowing"], 1, "know durum fiilidir, continuous olmaz: I've known him.")]}),
 ("past-perfect", "Past Perfect", "B1", 9, {
  "summary": "Geçmişteki bir olaydan daha önce olmuş eylemi anlatır: \"-mıştı\".",
  "rules": [
   {"title": "Yapı", "text": "özne + had + fiilin 3. hâli (V3)"},
   {"title": "İki geçmiş olay", "text": "Önce olan Past Perfect, sonra olan Past Simple olur."},
   {"title": "Tüm öznelerle had", "text": "had her özneyle aynıdır; kısaltması 'd: I'd, she'd."}],
  "forms": [
   {"label": "Olumlu", "formula": "özne + had + V3", "examples": [ex("When I arrived, the train had left.", "Vardığımda tren kalkmıştı."), ex("She had finished her work before 5.", "İşini 5'ten önce bitirmişti.")]},
   {"label": "Olumsuz", "formula": "özne + hadn't + V3", "examples": [ex("I hadn't seen the film before.", "Filmi daha önce görmemiştim."), ex("They hadn't eaten all day.", "Bütün gün yemek yememişlerdi.")]},
   {"label": "Soru", "formula": "Had + özne + V3 ...?", "examples": [ex("Had you ever been there before?", "Daha önce hiç orada bulunmuş muydun?"), ex("Had he left when you called?", "Aradığında çıkmış mıydı?")]}],
  "signals": ["before", "after", "by the time", "already", "just", "never ... before", "when"],
  "notes": ["When I arrived, the train left. = Ben varınca tren kalktı (aynı anda). / When I arrived, the train had left. = Ben varmadan kalkmıştı.",
            "by the time + Past Simple, ana cümle Past Perfect: By the time we got there, the shop had closed.",
            "Reported speech'te Past Simple → Past Perfect olur: \"I saw it.\" → He said he had seen it."],
  "exercises": [
   q("When we got to the cinema, the film ___.", ["already started", "had already started", "has already started"], 1, "Biz varmadan önce başlamıştı: had + V3."),
   q("By the time she called, I ___ to bed.", ["had gone", "went", "have gone"], 0, "by the time + Past Simple → ana cümle Past Perfect."),
   q("I ___ never seen snow before I moved to Erzurum.", ["have", "had", "was"], 1, "Geçmişteki bir andan önceki deneyim: had never seen."),
   q("___ they finished dinner when you arrived?", ["Have", "Did", "Had"], 2, "Soru: Had + özne + V3?"),
   q("After he ___ his homework, he went out.", ["had finished", "has finished", "finishes"], 0, "Önce biten eylem (ödev) Past Perfect, sonraki (çıkmak) Past Simple.")]}),
 ("future-continuous", "Future Continuous", "B1", 10, {
  "summary": "Gelecekte belli bir anda devam ediyor olacak eylemleri anlatır: \"-iyor olacağım\".",
  "rules": [
   {"title": "Yapı", "text": "özne + will be + fiil-ing"},
   {"title": "Gelecekte bir an", "text": "\"Yarın bu saatte\" gibi belli bir anda süren eylem için kullanılır."},
   {"title": "Kibar soru", "text": "Birinin planını kibarca sormak için: Will you be using the car tonight?"}],
  "forms": [
   {"label": "Olumlu", "formula": "özne + will be + V-ing", "examples": [ex("This time tomorrow I will be flying to Paris.", "Yarın bu saatte Paris'e uçuyor olacağım."), ex("At 9 pm she will be working.", "Akşam 9'da çalışıyor olacak.")]},
   {"label": "Olumsuz", "formula": "özne + won't be + V-ing", "examples": [ex("I won't be using my laptop tonight.", "Bu akşam laptopumu kullanmıyor olacağım."), ex("They won't be waiting for us.", "Bizi bekliyor olmayacaklar.")]},
   {"label": "Soru", "formula": "Will + özne + be + V-ing ...?", "examples": [ex("Will you be staying at home tonight?", "Bu akşam evde mi olacaksın?"), ex("What will you be doing at 10?", "Saat 10'da ne yapıyor olacaksın?")]}],
  "signals": ["this time tomorrow", "at 8 pm tomorrow", "next week at this time", "all day tomorrow"],
  "notes": ["Don't call at 8, I'll be having dinner. = 8'de arama, yemek yiyor olacağım.",
            "Future Simple bir karar / tahmin, Future Continuous o anda sürecek eylemdir.",
            "Zaman bağlaçlarından (when, while) sonra will kullanılmaz: When you arrive, I'll be waiting."],
  "exercises": [
   q("This time tomorrow I ___ on the beach.", ["will lie", "will be lying", "am lying"], 1, "Gelecekte belli bir anda süren eylem: will be + V-ing."),
   q("Don't call me at 9. I ___ a meeting.", ["will be having", "have", "had"], 0, "9'da sürecek bir eylem: will be having."),
   q("___ you be using the car tonight?", ["Are", "Will", "Do"], 1, "Kibar plan sorusu: Will you be + V-ing?"),
   q("At midnight we ___ sleeping.", ["will be", "will", "are being"], 0, "will be + V-ing: will be sleeping."),
   q("When you arrive, I ___ for you at the station.", ["will wait", "will be waiting", "am waited"], 1, "Sen vardığında sürüyor olacak eylem: will be waiting.")]}),
 ("past-perfect-continuous", "Past Perfect Continuous", "B2", 14, {
  "summary": "Geçmişteki bir andan önce başlayıp o ana kadar süren eylemi, süresini vurgulayarak anlatır: \"-mekteydi, -iyordu\".",
  "rules": [
   {"title": "Yapı", "text": "özne + had been + fiil-ing"},
   {"title": "Süre vurgusu", "text": "Geçmişteki bir olaya kadar ne kadar süredir devam ettiğini söyler: for / since ile."},
   {"title": "Sebep gösterme", "text": "Geçmişteki bir sonucun sebebini açıklar: He was tired because he had been running."}],
  "forms": [
   {"label": "Olumlu", "formula": "özne + had been + V-ing", "examples": [ex("I had been waiting for an hour when the bus came.", "Otobüs geldiğinde bir saattir bekliyordum."), ex("She was tired because she had been working all day.", "Bütün gün çalıştığı için yorgundu.")]},
   {"label": "Olumsuz", "formula": "özne + hadn't been + V-ing", "examples": [ex("He hadn't been sleeping well before the exam.", "Sınavdan önce iyi uyuyamıyordu."), ex("They hadn't been living there long.", "Orada uzun süredir yaşamıyorlardı.")]},
   {"label": "Soru", "formula": "Had + özne + been + V-ing ...?", "examples": [ex("How long had you been studying before you took the test?", "Sınava girmeden önce ne kadar süredir çalışıyordun?"), ex("Had it been raining?", "Yağmur yağıyor muydu?")]}],
  "signals": ["for", "since", "how long", "before", "when", "all day", "by the time"],
  "notes": ["Past Perfect biten eylemi, Past Perfect Continuous o ana kadar süren süreci vurgular.",
            "The ground was wet. It had been raining. = Yer ıslaktı, yağmur yağıyormuş (görünen sonuç).",
            "Durum fiilleri continuous olmaz: I had known him for years (had been knowing değil)."],
  "exercises": [
   q("We ___ for two hours when the taxi finally came.", ["had been waiting", "have been waiting", "were waited"], 0, "Geçmişteki bir ana kadar süren eylem + for: had been + V-ing."),
   q("His clothes were dirty because he ___ in the garden.", ["has been working", "had been working", "is working"], 1, "Geçmişteki bir sonucun sebebi: had been + V-ing."),
   q("How long ___ she been living there before she moved?", ["has", "had", "did"], 1, "Soru: How long had + özne + been + V-ing?"),
   q("I ___ him for years before we became friends.", ["had been knowing", "had known", "have known"], 1, "know durum fiilidir: had known."),
   q("They were out of breath. They ___.", ["had been running", "have run", "run"], 0, "Görünen sonuç (nefes nefese) → had been running.")]}),
 ("future-perfect", "Future Perfect", "B2", 15, {
  "summary": "Gelecekte belli bir zamana kadar bitmiş olacak eylemleri anlatır: \"-mış olacağım\".",
  "rules": [
   {"title": "Yapı", "text": "özne + will have + fiilin 3. hâli (V3)"},
   {"title": "by + zaman", "text": "Genelde \"by\" (en geç) ile kullanılır: by Friday, by 2030, by the time ..."},
   {"title": "Tüm öznelerle will have", "text": "will have her özneyle aynıdır; kısaltması 'll have."}],
  "forms": [
   {"label": "Olumlu", "formula": "özne + will have + V3", "examples": [ex("I will have finished the report by Friday.", "Raporu cumaya kadar bitirmiş olacağım."), ex("By 2030 they will have built a new airport.", "2030'a kadar yeni bir havalimanı inşa etmiş olacaklar.")]},
   {"label": "Olumsuz", "formula": "özne + won't have + V3", "examples": [ex("She won't have arrived by 6.", "Saat 6'ya kadar varmış olmayacak."), ex("We won't have finished before dinner.", "Akşam yemeğinden önce bitirmiş olmayacağız.")]},
   {"label": "Soru", "formula": "Will + özne + have + V3 ...?", "examples": [ex("Will you have finished by tomorrow?", "Yarına kadar bitirmiş olacak mısın?"), ex("How much will he have saved by then?", "O zamana kadar ne kadar biriktirmiş olacak?")]}],
  "signals": ["by", "by then", "by the time", "by the end of", "before", "in two years' time"],
  "notes": ["by the time + Present Simple, ana cümle Future Perfect: By the time you arrive, I will have cooked dinner.",
            "until / till değil, by kullanılır: by Monday = en geç pazartesi.",
            "Future Perfect bitmişliği, Future Continuous o anda sürmeyi anlatır."],
  "exercises": [
   q("By next year, I ___ from university.", ["will graduate", "will have graduated", "have graduated"], 1, "Gelecekteki bir zamana kadar bitmiş olacak: will have + V3."),
   q("By the time you get home, I ___ dinner.", ["will have cooked", "cooked", "had cooked"], 0, "by the time + Present Simple → ana cümle Future Perfect."),
   q("She ___ have finished the book by Sunday.", ["won't", "doesn't", "hasn't"], 0, "Olumsuz: won't have + V3."),
   q("___ you have done the work by 5 pm?", ["Do", "Will", "Have"], 1, "Soru: Will + özne + have + V3?"),
   q("I will have finished it ___ Friday.", ["until", "by", "since"], 1, "Future Perfect ile \"en geç\" anlamında by kullanılır.")]}),
 ("future-perfect-continuous", "Future Perfect Continuous", "B2", 16, {
  "summary": "Gelecekteki bir ana kadar ne kadar süredir devam ediyor olacağını anlatır: \"... -dır -iyor olacağım\".",
  "rules": [
   {"title": "Yapı", "text": "özne + will have been + fiil-ing"},
   {"title": "Süre vurgusu", "text": "Genelde for + süre ve by / by the time ile kullanılır."},
   {"title": "Az kullanılır", "text": "Günlük dilde seyrektir ama sınavlarda süre vurgusu için çıkar."}],
  "forms": [
   {"label": "Olumlu", "formula": "özne + will have been + V-ing", "examples": [ex("By June I will have been working here for ten years.", "Hazirana kadar burada on yıldır çalışıyor olacağım."), ex("By 8 pm she will have been driving for six hours.", "Akşam 8'e kadar altı saattir araba kullanıyor olacak.")]},
   {"label": "Olumsuz", "formula": "özne + won't have been + V-ing", "examples": [ex("They won't have been living here long by then.", "O zamana kadar burada uzun süredir yaşıyor olmayacaklar."), ex("I won't have been waiting long.", "Uzun süredir bekliyor olmayacağım.")]},
   {"label": "Soru", "formula": "Will + özne + have been + V-ing ...?", "examples": [ex("How long will you have been studying by the exam?", "Sınava kadar ne kadar süredir çalışıyor olacaksın?"), ex("Will they have been travelling for a week?", "Bir haftadır yolculuk ediyor olacaklar mı?")]}],
  "signals": ["for", "by", "by the time", "by then", "how long"],
  "notes": ["Future Perfect bitmişliği, Future Perfect Continuous o ana kadarki süreyi vurgular.",
            "By the time he retires, he will have been teaching for 40 years.",
            "Durum fiilleri continuous olmaz: By May I will have known her for a year."],
  "exercises": [
   q("By December, I ___ English for five years.", ["will have been learning", "will learn", "have been learning"], 0, "Gelecekteki bir ana kadar süre (for five years): will have been + V-ing."),
   q("By the time he retires, he ___ here for 30 years.", ["will work", "will have been working", "has worked"], 1, "by the time + süre → will have been + V-ing."),
   q("How long will you ___ waiting by then?", ["have been", "be", "had been"], 0, "Soru: How long will + özne + have been + V-ing?"),
   q("By 6 pm, we ___ been driving for ten hours.", ["will", "will have", "would"], 1, "will have been + V-ing."),
   q("By next month I ___ her for a year.", ["will have been knowing", "will have known", "will know"], 1, "know durum fiilidir: will have known.")]}),
]

def sql_lit(s): return "'" + s.replace("'", "''") + "'"

def build(name):
    rows = []
    for slug, title, level, pos, content in TOPICS:
        assert len(content["exercises"]) == 5
        for e in content["exercises"]:
            assert "___" in e["sentence"] and 0 <= e["answer"] < len(e["options"])
        j = json.dumps(content, ensure_ascii=False)
        assert "$j$" not in j
        rows.append(f"  ({sql_lit(slug)}, {sql_lit(title)}, {sql_lit(level)}, {pos}, $j${j}$j$::jsonb)")
    sql = ("-- Generated by supabase/content/grammar_tenses.py. Edit that file, not this one.\n"
           "-- The tenses that had no topic of their own. Safe to run more than once.\n"
           "insert into public.grammar_topics (slug, title, level, position, content)\nvalues\n"
           + ",\n".join(rows) +
           "\non conflict (slug) do update\n  set title = excluded.title, level = excluded.level,\n"
           "      position = excluded.position, content = excluded.content;\n")
    out = pathlib.Path(__file__).parent.parent / "migrations" / f"{name}.sql"
    out.write_text(sql)
    print(f"wrote {out} ({len(rows)} topics)")

if __name__ == "__main__":
    build(sys.argv[1])
