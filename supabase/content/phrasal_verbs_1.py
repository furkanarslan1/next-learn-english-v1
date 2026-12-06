# Phrasal verbs, set 1: rich card content.
# `python3 supabase/content/build_words.py` turns this into a migration.
#
# Each word:
#   english, turkish (short meaning, used by quizzes), level (enum: B1/B2),
#   synonyms, and `details` shown on the card:
#     level_label  CEFR range shown on the card ("B1–B2")
#     ipa          pronunciation
#     meanings     list of meanings
#     when         "Hangi durumlarda kullanılır?"
#     examples     [(en, tr), ...]
#     notes        [{title, text?, items?: [(en, tr?, ok?)]}]  ("Önemli kullanım")
#
# Decks: (title, level, yds_title, [english, ...]). A word may already exist
# (e.g. "deal with"): it is linked, not duplicated, and its card is enriched.

DECKS = [
    ("Phrasal Verbs B1 · 1", "B1", "YDS · Phrasal Verbs 1", ["check out", "get off", "give back", "go over", "go up"]),
    ("Phrasal Verbs B1 · 2", "B1", "YDS · Phrasal Verbs 2", ["join in", "look out", "move on", "pay back", "put away"]),
    ("Phrasal Verbs B1 · 3", "B1", "YDS · Phrasal Verbs 3", ["slow down", "stay up", "throw up", "turn into", "warm up"]),
    ("Phrasal Verbs B2 · 1", "B2", "YDS · Phrasal Verbs 4", ["blow up", "deal with", "die out", "fit in", "hold back"]),
    ("Phrasal Verbs B2 · 2", "B2", "YDS · Phrasal Verbs 5", ["look back on", "put forward", "run over", "settle down", "talk into"]),
]

OK, BAD = True, False

WORDS = {
    "blow up": dict(
        turkish="patlamak; çok sinirlenmek",
        level="B2",
        synonyms=["explode", "lose one's temper"],
        details=dict(
            level_label="B1–B2",
            ipa="/bloʊ ʌp/",
            meanings=[
                "Patlamak.",
                "Çok sinirlenmek, öfkeden patlamak.",
                "Bir şeyin aniden büyümesi veya popülerleşmesi.",
            ],
            when="İki kişinin tartıştığını ve birinin aniden çok sinirlendiğini düşün. O kişinin tepkisini anlatırken blow up kullanabilirsin.",
            examples=[
                ("My boss blew up when I made that mistake.", "Patronum o hatayı yaptığımda çok sinirlendi."),
                ("The car blew up.", "Araba patladı."),
                ("Don't blow up over such a small problem.", "Bu kadar küçük bir sorun yüzünden öfkelenme."),
            ],
            notes=[
                dict(
                    title="Blow up at someone",
                    text="Birine çok sert şekilde öfkelenmek.",
                    items=[("He blew up at me yesterday.", "Dün bana çok fena çıkıştı.", None)],
                )
            ],
        ),
    ),
    "check out": dict(
        turkish="göz atmak, incelemek; (otelden) çıkış yapmak",
        level="B1",
        synonyms=["look at", "examine"],
        details=dict(
            level_label="B1–B2",
            ipa="/tʃek aʊt/",
            meanings=["İncelemek, göz atmak.", "Otelden çıkış yapmak.", "Bir şeyi kontrol etmek."],
            when="Bir arkadaşın sana yeni bir telefon, film veya internet sitesi önerdiğinde incelemeni söylemek için çok sık kullanılır.",
            examples=[
                ("You should check out this website.", "Bu internet sitesine bir göz atmalısın."),
                ("I checked out of the hotel at 11 a.m.", "Otelden sabah 11'de çıkış yaptım."),
                ("Can you check out this problem?", "Bu sorunu kontrol edebilir misin?"),
            ],
            notes=[
                dict(
                    title="Ayrılabilir fiil",
                    text="Nesne ortaya da sona da gelebilir. Ama zamir (it, them) kullanırsan zamir ortada olmalı.",
                    items=[
                        ("Check out this app.", None, OK),
                        ("Check this app out.", None, OK),
                        ("Check it out.", None, OK),
                        ("Check out it.", None, BAD),
                    ],
                )
            ],
        ),
    ),
    "deal with": dict(
        turkish="ilgilenmek, başa çıkmak",
        level="B2",
        synonyms=["handle", "cope with"],
        details=dict(
            level_label="B1–B2",
            ipa="/diːl wɪð/",
            meanings=[
                "Bir sorunla ilgilenmek.",
                "Bir durumla başa çıkmak.",
                "Bir kişiyle veya konuyla muhatap olmak.",
            ],
            when="Bir problem çıktığında, o problemi çözmek veya yönetmek zorunda kaldığını anlatırken kullanılır. Özellikle iş hayatında ve günlük İngilizcede çok kullanışlıdır.",
            examples=[
                ("I have to deal with a difficult customer.", "Zor bir müşteriyle ilgilenmek zorundayım."),
                ("We need to deal with this issue immediately.", "Bu sorunla hemen ilgilenmemiz gerekiyor."),
                ("How do you deal with stress?", "Stresle nasıl başa çıkıyorsun?"),
                ("I'm dealing with a bug in the application.", "Uygulamadaki bir hatayla ilgileniyorum."),
            ],
            notes=[
                dict(
                    title="Benzer ama aynı değil",
                    items=[
                        ("look into a problem", "Bir problemi araştırmak.", None),
                        ("deal with a problem", "Bir problemle ilgilenmek, onu ele almak.", None),
                        ("solve a problem", "Bir problemi çözmek.", None),
                    ],
                ),
                dict(
                    title="Ayrılmaz fiil",
                    text="Nesne her zaman with'ten sonra gelir.",
                    items=[("Deal with it.", None, OK), ("Deal it with.", None, BAD)],
                ),
            ],
        ),
    ),
    "die out": dict(
        turkish="yok olmak, nesli tükenmek",
        level="B2",
        synonyms=["disappear", "become extinct"],
        details=dict(
            level_label="B2",
            ipa="/daɪ aʊt/",
            meanings=["Zamanla yok olmak, ortadan kalkmak, nesli tükenmek."],
            when="Bir hayvan türünün neslinin tükenmesi, eski bir geleneğin unutulması veya bir alışkanlığın zamanla ortadan kalkması gibi durumlarda kullanılır.",
            examples=[
                ("Some animal species may die out.", "Bazı hayvan türlerinin nesli tükenebilir."),
                ("This old tradition is slowly dying out.", "Bu eski gelenek yavaş yavaş kayboluyor."),
                ("Many old languages have died out.", "Birçok eski dil yok oldu."),
            ],
            notes=[
                dict(
                    title="Süreç mi, sonuç mu?",
                    text="Die out bir şeyin zaman içinde ortadan kalkmasını anlatır. Nesne almaz.",
                    items=[
                        ("The tradition is dying out.", "Kaybolma süreci devam ediyor.", None),
                        ("The tradition has died out.", "Artık ortadan kalkmış.", None),
                    ],
                )
            ],
        ),
    ),
    "fit in": dict(
        turkish="uyum sağlamak, ortama uymak",
        level="B2",
        synonyms=["belong", "adapt"],
        details=dict(
            level_label="B1–B2",
            ipa="/fɪt ɪn/",
            meanings=[
                "Bir ortama uyum sağlamak.",
                "Bir gruba ait hissetmek.",
                "Bir yere veya programa sığmak.",
            ],
            when="Yeni bir işe başladığını düşün. İş arkadaşlarınla anlaşmaya, ortama alışmaya çalışıyorsun. İşte bu durumu anlatmak için fit in kullanabilirsin.",
            examples=[
                ("It was difficult to fit in at my new job.", "Yeni işimde ortama uyum sağlamak zordu."),
                ("I don't feel like I fit in here.", "Buraya aitmişim gibi hissetmiyorum."),
                ("She quickly fit in with her new colleagues.", "Yeni iş arkadaşlarına hızla uyum sağladı."),
            ],
            notes=[
                dict(
                    title="Fit in with someone/something",
                    text="Bir kişiyle veya grubun genel yapısıyla uyum sağlamak.",
                    items=[("Can you fit me in on Friday?", "Beni cuma gününe sıkıştırabilir misin? (programa sığdırmak)", None)],
                )
            ],
        ),
    ),
    "get off": dict(
        turkish="(araçtan) inmek",
        level="B1",
        synonyms=["alight", "leave"],
        details=dict(
            level_label="A2–B1",
            ipa="/ɡet ɔːf/",
            meanings=[
                "Otobüs, tren, uçak gibi bir araçtan inmek.",
                "İşten çıkmak, paydos etmek.",
                "Bir cezadan kurtulmak veya hafif ceza almak.",
            ],
            when="Otobüste ya da trende hangi durakta ineceğini söylerken, ya da işten saat kaçta çıktığını anlatırken kullanılır.",
            examples=[
                ("We need to get off at the next stop.", "Sonraki durakta inmemiz gerekiyor."),
                ("What time do you get off work?", "İşten saat kaçta çıkıyorsun?"),
                ("He got off with a small fine.", "Küçük bir para cezasıyla kurtuldu."),
            ],
            notes=[
                dict(
                    title="Hangi araçtan?",
                    text="Ayakta durulabilen büyük araçlar (otobüs, tren, uçak) ve bisiklet, at için get off; araba ve taksi için get out of kullanılır.",
                    items=[
                        ("Get off the bus.", None, OK),
                        ("Get out of the car.", None, OK),
                        ("Get off the car.", None, BAD),
                    ],
                )
            ],
        ),
    ),
    "give back": dict(
        turkish="geri vermek",
        level="B1",
        synonyms=["return"],
        details=dict(
            level_label="A2–B1",
            ipa="/ɡɪv bæk/",
            meanings=[
                "Ödünç alınan bir şeyi geri vermek, iade etmek.",
                "Topluma veya bir yere katkıda bulunmak (give back to).",
            ],
            when="Birinden ödünç aldığın kitabı, kalemi ya da parayı sahibine döndürdüğünü anlatırken kullanılır.",
            examples=[
                ("Can you give me back my pen?", "Kalemimi geri verebilir misin?"),
                ("I'll give the book back tomorrow.", "Kitabı yarın geri veririm."),
                ("He wants to give back to his community.", "Yaşadığı topluma bir şeyler kazandırmak istiyor."),
            ],
            notes=[
                dict(
                    title="Ayrılabilir fiil",
                    text="Zamir kullanırsan ortaya gelir.",
                    items=[
                        ("Give it back.", None, OK),
                        ("Give back the money.", None, OK),
                        ("Give back it.", None, BAD),
                    ],
                )
            ],
        ),
    ),
    "go over": dict(
        turkish="gözden geçirmek",
        level="B1",
        synonyms=["review", "check"],
        details=dict(
            level_label="B1",
            ipa="/ɡoʊ ˈoʊvər/",
            meanings=[
                "Bir şeyi dikkatle gözden geçirmek, incelemek.",
                "Bir konunun üzerinden tekrar geçmek.",
                "Birinin yanına, evine gitmek (go over to).",
            ],
            when="Sınavdan önce notlarına bakmayı, bir sunumu son kez kontrol etmeyi veya bir planı tekrar konuşmayı anlatırken kullanılır.",
            examples=[
                ("Let's go over the plan again.", "Planı bir kez daha gözden geçirelim."),
                ("I went over my notes before the exam.", "Sınavdan önce notlarımın üzerinden geçtim."),
                ("Can you go over this report?", "Bu raporu inceleyebilir misin?"),
            ],
            notes=[
                dict(
                    title="Ayrılmaz fiil",
                    text="Nesne her zaman over'dan sonra gelir.",
                    items=[("Go over it.", None, OK), ("Go it over.", None, BAD)],
                )
            ],
        ),
    ),
    "go up": dict(
        turkish="artmak, yükselmek",
        level="B1",
        synonyms=["increase", "rise"],
        details=dict(
            level_label="A2–B1",
            ipa="/ɡoʊ ʌp/",
            meanings=[
                "Fiyat, sayı veya miktarın artması.",
                "Yukarı çıkmak.",
                "Bir binanın inşa edilmesi, yükselmesi.",
            ],
            when="Fiyatların, kiraların veya sıcaklığın arttığını anlatırken günlük dilde çok sık kullanılır.",
            examples=[
                ("Prices have gone up again.", "Fiyatlar yine arttı."),
                ("Go up the stairs and turn left.", "Merdivenlerden çık ve sola dön."),
                ("A new building is going up next to our office.", "Ofisimizin yanında yeni bir bina yükseliyor."),
            ],
            notes=[
                dict(
                    title="Zıttı ve resmi karşılığı",
                    text="Zıttı go down'dır. Yazılı ve resmi dilde increase veya rise tercih edilir.",
                    items=[("Sales went up by 10%.", "Satışlar %10 arttı.", None)],
                )
            ],
        ),
    ),
    "hold back": dict(
        turkish="kendini tutmak, geri durmak",
        level="B2",
        synonyms=["restrain", "hide"],
        details=dict(
            level_label="B2",
            ipa="/hoʊld bæk/",
            meanings=[
                "Duygularını bastırmak, kendini tutmak.",
                "Birinin ilerlemesini engellemek, geri tutmak.",
                "Bir bilgiyi saklamak, söylememek.",
            ],
            when="Ağlamamak için kendini tuttuğunu, ya da korkularının seni geri tuttuğunu anlatırken kullanılır.",
            examples=[
                ("She held back her tears.", "Gözyaşlarını tuttu."),
                ("Fear is holding you back.", "Korku seni geri tutuyor."),
                ("I felt he was holding something back.", "Bir şey sakladığını hissettim."),
            ],
            notes=[
                dict(
                    title="Hold back from + -ing",
                    text="Bir şeyi yapmamak için kendini tutmak.",
                    items=[("I held back from saying anything.", "Hiçbir şey söylememek için kendimi tuttum.", None)],
                )
            ],
        ),
    ),
    "join in": dict(
        turkish="katılmak, dahil olmak",
        level="B1",
        synonyms=["participate", "take part"],
        details=dict(
            level_label="B1",
            ipa="/dʒɔɪn ɪn/",
            meanings=["Devam eden bir etkinliğe, oyuna veya sohbete katılmak."],
            when="Herkes şarkı söylerken, oyun oynarken veya sohbet ederken sen de dahil olduğunda kullanılır.",
            examples=[
                ("Everyone joined in the song.", "Herkes şarkıya katıldı."),
                ("Can I join in?", "Ben de katılabilir miyim?"),
                ("He never joins in the conversation.", "Sohbete hiç dahil olmuyor."),
            ],
            notes=[
                dict(
                    title="Join mi, join in mi?",
                    items=[
                        ("join a club / a team", "Bir kulübe, takıma üye olmak.", None),
                        ("join in a game / a conversation", "Devam eden bir etkinliğe katılmak.", None),
                    ],
                )
            ],
        ),
    ),
    "look back on": dict(
        turkish="geriye dönüp bakmak",
        level="B2",
        synonyms=["remember", "recall"],
        details=dict(
            level_label="B2",
            ipa="/lʊk bæk ɑːn/",
            meanings=["Geçmişteki bir döneme veya olaya dönüp bakmak, onu hatırlamak."],
            when="Okul yılları, eski bir iş ya da zor bir dönem gibi geçmiş deneyimleri bugünden değerlendirirken kullanılır.",
            examples=[
                ("I look back on my school years with happiness.", "Okul yıllarıma mutlulukla dönüp bakıyorum."),
                ("When you look back on this day, you'll laugh.", "Bu güne dönüp baktığında güleceksin."),
            ],
            notes=[
                dict(
                    title="Kalıplar",
                    items=[
                        ("look back on + geçmiş bir dönem", "O döneme dönüp bakmak.", None),
                        ("Never look back.", "Geçmişe takılma, pişmanlık duyma.", None),
                    ],
                )
            ],
        ),
    ),
    "look out": dict(
        turkish="dikkat etmek",
        level="B1",
        synonyms=["watch out", "be careful"],
        details=dict(
            level_label="A2–B1",
            ipa="/lʊk aʊt/",
            meanings=["Dikkat etmek, tehlikeye karşı uyanık olmak.", "Pencereden dışarı bakmak (look out of)."],
            when="Birini bir tehlikeye karşı aniden uyarırken kullanılır: tıpkı Türkçedeki \"Dikkat et!\" gibi.",
            examples=[
                ("Look out! A car is coming.", "Dikkat et! Araba geliyor."),
                ("Look out for pickpockets.", "Yankesicilere karşı dikkatli ol."),
                ("She looked out of the window.", "Pencereden dışarı baktı."),
            ],
            notes=[
                dict(
                    title="Look out for something",
                    text="Bir şeye karşı gözünü dört açmak. Watch out! de aynı anlamda kullanılır.",
                )
            ],
        ),
    ),
    "move on": dict(
        turkish="yoluna devam etmek; geride bırakmak",
        level="B1",
        synonyms=["continue", "get over"],
        details=dict(
            level_label="B1",
            ipa="/muːv ɑːn/",
            meanings=[
                "Kötü bir deneyimi geride bırakıp hayatına devam etmek.",
                "Bir sonraki konuya, aşamaya geçmek.",
                "Bir yerden ayrılıp yola devam etmek.",
            ],
            when="Bir ayrılık veya hayal kırıklığından sonra toparlandığını, ya da bir toplantıda sonraki konuya geçildiğini anlatırken kullanılır.",
            examples=[
                ("It's time to move on.", "Artık geride bırakma zamanı."),
                ("Let's move on to the next topic.", "Bir sonraki konuya geçelim."),
                ("After the breakup, she moved on quickly.", "Ayrılıktan sonra hızla toparlanıp hayatına devam etti."),
            ],
            notes=[
                dict(
                    title="Move on to + isim",
                    text="Bir sonraki şeye geçmek.",
                    items=[("Let's move on to question five.", "Beşinci soruya geçelim.", None)],
                )
            ],
        ),
    ),
    "pay back": dict(
        turkish="(borç) geri ödemek; acısını çıkarmak",
        level="B1",
        synonyms=["repay", "get revenge"],
        details=dict(
            level_label="B1",
            ipa="/peɪ bæk/",
            meanings=["Borcu geri ödemek.", "Birinden intikam almak, acısını çıkarmak."],
            when="Birinden aldığın borcu ödeyeceğini söylerken veya sana kötülük yapan birine karşılık vereceğini anlatırken kullanılır.",
            examples=[
                ("I'll pay you back next week.", "Sana gelecek hafta geri öderim."),
                ("He paid back the loan in two years.", "Krediyi iki yılda geri ödedi."),
                ("I'll pay him back for what he did.", "Yaptığının acısını ondan çıkaracağım."),
            ],
            notes=[
                dict(
                    title="Ayrılabilir fiil",
                    text="Payback (isim) intikam demektir.",
                    items=[
                        ("Pay me back.", None, OK),
                        ("Pay back the money.", None, OK),
                        ("Pay back me.", None, BAD),
                    ],
                )
            ],
        ),
    ),
    "put away": dict(
        turkish="kaldırmak, yerine koymak",
        level="B1",
        synonyms=["store", "tidy up"],
        details=dict(
            level_label="A2–B1",
            ipa="/pʊt əˈweɪ/",
            meanings=[
                "Bir şeyi kaldırıp yerine koymak.",
                "Para biriktirmek, kenara koymak.",
                "Birini hapse atmak (gündelik dil).",
            ],
            when="Oyuncakları, kıyafetleri ya da bulaşıkları toplayıp yerlerine koymayı anlatırken kullanılır.",
            examples=[
                ("Put your toys away.", "Oyuncaklarını kaldır."),
                ("I put away some money every month.", "Her ay biraz para biriktiriyorum."),
                ("He was put away for ten years.", "On yıl hapis yattı."),
            ],
            notes=[
                dict(
                    title="Ayrılabilir fiil",
                    items=[
                        ("Put them away.", None, OK),
                        ("Put away your phone.", None, OK),
                        ("Put away them.", None, BAD),
                    ],
                )
            ],
        ),
    ),
    "put forward": dict(
        turkish="(fikir) öne sürmek",
        level="B2",
        synonyms=["propose", "suggest"],
        details=dict(
            level_label="B2",
            ipa="/pʊt ˈfɔːrwərd/",
            meanings=["Bir fikir, öneri veya teori ortaya atmak.", "Birini aday göstermek.", "Saati ileri almak."],
            when="Toplantılarda, akademik metinlerde ve haberlerde bir önerinin veya görüşün ortaya konduğunu anlatırken kullanılır. Resmi bir ifadedir.",
            examples=[
                ("She put forward a new idea.", "Yeni bir fikir öne sürdü."),
                ("Several plans were put forward.", "Birkaç plan önerildi."),
                ("Put your clocks forward one hour.", "Saatlerinizi bir saat ileri alın."),
            ],
            notes=[
                dict(
                    title="Sık kalıplar",
                    text="Sınav metinlerinde sık geçer.",
                    items=[
                        ("put forward a theory", "Bir teori ortaya atmak.", None),
                        ("put forward a proposal", "Bir öneri sunmak.", None),
                    ],
                )
            ],
        ),
    ),
    "run over": dict(
        turkish="(araçla) ezmek",
        level="B2",
        synonyms=["hit", "knock down"],
        details=dict(
            level_label="B1–B2",
            ipa="/rʌn ˈoʊvər/",
            meanings=[
                "Bir araçla birine veya bir şeye çarpıp ezmek.",
                "Bir süreyi aşmak, uzamak.",
                "Bir şeyin üzerinden hızlıca geçmek.",
            ],
            when="Trafik kazalarını anlatırken, ya da bir toplantının planlanandan uzun sürdüğünü söylerken kullanılır.",
            examples=[
                ("The cat was run over by a car.", "Kediyi bir araba ezdi."),
                ("The meeting ran over by twenty minutes.", "Toplantı yirmi dakika uzadı."),
                ("Let's run over the main points.", "Ana noktaların üzerinden hızlıca geçelim."),
            ],
            notes=[
                dict(
                    title="Genelde edilgen",
                    text="Ezmek anlamında çoğunlukla be run over (by) kalıbıyla kullanılır.",
                    items=[("He was nearly run over.", "Neredeyse araba çarpıyordu.", None)],
                )
            ],
        ),
    ),
    "settle down": dict(
        turkish="yerleşmek, düzene girmek",
        level="B2",
        synonyms=["calm down", "settle"],
        details=dict(
            level_label="B1–B2",
            ipa="/ˈsetl daʊn/",
            meanings=[
                "Bir yere yerleşip düzenli bir hayat kurmak.",
                "Sakinleşmek.",
                "Yeni bir duruma alışmak.",
            ],
            when="Evlenip bir şehre yerleşmeyi, ya da gürültü yapan birinin sakinleşmesini anlatırken kullanılır.",
            examples=[
                ("They got married and settled down in Izmir.", "Evlenip İzmir'e yerleştiler."),
                ("Settle down, children!", "Sakin olun çocuklar!"),
                ("It took me a month to settle down in the new job.", "Yeni işe alışmam bir ay sürdü."),
            ],
            notes=[
                dict(
                    title="Settle down mı, settle in mi?",
                    items=[
                        ("settle down", "Düzen kurmak, durulmak, sakinleşmek.", None),
                        ("settle in", "Yeni bir eve, işe veya okula alışmak.", None),
                    ],
                )
            ],
        ),
    ),
    "slow down": dict(
        turkish="yavaşlamak",
        level="B1",
        synonyms=["decelerate", "ease off"],
        details=dict(
            level_label="A2–B1",
            ipa="/sloʊ daʊn/",
            meanings=["Yavaşlamak.", "Bir şeyi yavaşlatmak.", "Tempoyu düşürüp dinlenmek."],
            when="Hızlı giden bir araç için, yavaşlayan ekonomi için ya da çok yoğun çalışan birine dinlenmesini söylerken kullanılır.",
            examples=[
                ("Slow down, you're driving too fast.", "Yavaşla, çok hızlı sürüyorsun."),
                ("The economy is slowing down.", "Ekonomi yavaşlıyor."),
                ("You should slow down and rest.", "Biraz yavaşlayıp dinlenmelisin."),
            ],
            notes=[
                dict(
                    title="Zıttı: speed up",
                    text="Nesne alınca ayrılabilir.",
                    items=[("Slow it down.", None, OK), ("Slow down it.", None, BAD)],
                )
            ],
        ),
    ),
    "stay up": dict(
        turkish="geç saate kadar uyumamak",
        level="B1",
        synonyms=["sit up", "stay awake"],
        details=dict(
            level_label="B1",
            ipa="/steɪ ʌp/",
            meanings=["Yatma saatini geçirip geç saate kadar uyanık kalmak."],
            when="Ders çalışmak, film izlemek veya bir haberi beklemek için gece geç saate kadar yatmadığını anlatırken kullanılır.",
            examples=[
                ("I stayed up all night studying.", "Ders çalışarak bütün gece uyumadım."),
                ("Don't stay up too late.", "Çok geç saate kadar oturma."),
                ("We stayed up to watch the match.", "Maçı izlemek için yatmadık."),
            ],
            notes=[
                dict(
                    title="Karıştırma",
                    items=[
                        ("stay up", "Geç saate kadar yatmamak.", None),
                        ("wake up", "Uyanmak.", None),
                        ("get up", "Yataktan kalkmak.", None),
                    ],
                )
            ],
        ),
    ),
    "talk into": dict(
        turkish="ikna etmek",
        level="B2",
        synonyms=["persuade", "convince"],
        details=dict(
            level_label="B2",
            ipa="/tɔːk ˈɪntuː/",
            meanings=["Birini bir şeyi yapmaya ikna etmek."],
            when="Başta istemediğin bir şeyi, biri konuşarak sana yaptırdığında kullanılır.",
            examples=[
                ("She talked me into buying a new phone.", "Beni yeni bir telefon almaya ikna etti."),
                ("Don't let him talk you into it.", "Seni buna ikna etmesine izin verme."),
            ],
            notes=[
                dict(
                    title="Talk someone into doing something",
                    text="Kişi ortaya gelir, arkasından -ing gelir. Zıttı: talk someone out of (vazgeçirmek).",
                    items=[
                        ("He talked me into going.", None, OK),
                        ("He talked into me going.", None, BAD),
                        ("She talked me out of it.", "Beni bundan vazgeçirdi.", None),
                    ],
                )
            ],
        ),
    ),
    "throw up": dict(
        turkish="kusmak",
        level="B1",
        synonyms=["vomit", "be sick"],
        details=dict(
            level_label="B1",
            ipa="/θroʊ ʌp/",
            meanings=["Kusmak (gündelik dil).", "Bir sorunu veya sonucu ortaya çıkarmak."],
            when="Midesi bulanan, hasta olan birinin durumunu anlatırken günlük dilde kullanılır.",
            examples=[
                ("I felt sick and threw up.", "Midem bulandı ve kustum."),
                ("The baby threw up on my shirt.", "Bebek gömleğime kustu."),
                ("The research threw up some interesting results.", "Araştırma bazı ilginç sonuçlar ortaya çıkardı."),
            ],
            notes=[
                dict(
                    title="Daha resmi karşılıklar",
                    text="Resmi dilde vomit kullanılır. İngiliz İngilizcesinde be sick de kusmak anlamına gelir.",
                )
            ],
        ),
    ),
    "turn into": dict(
        turkish="-e dönüşmek",
        level="B1",
        synonyms=["become", "change into"],
        details=dict(
            level_label="B1",
            ipa="/tɜːrn ˈɪntuː/",
            meanings=["Bir şeye dönüşmek.", "Bir şeyi başka bir şeye dönüştürmek (turn A into B)."],
            when="Bir şeyin biçim veya durum değiştirdiğini anlatırken kullanılır: suyun buza, tırtılın kelebeğe dönüşmesi gibi.",
            examples=[
                ("Water turns into ice at 0°C.", "Su 0 derecede buza dönüşür."),
                ("The caterpillar turned into a butterfly.", "Tırtıl kelebeğe dönüştü."),
                ("They turned the old factory into a museum.", "Eski fabrikayı müzeye dönüştürdüler."),
            ],
            notes=[
                dict(
                    title="Turn A into B",
                    text="Dönüştürülen şey turn ile into arasına gelir.",
                    items=[("Turn the room into an office.", None, OK), ("Turn into the room an office.", None, BAD)],
                )
            ],
        ),
    ),
    "warm up": dict(
        turkish="ısınmak; ısıtmak",
        level="B1",
        synonyms=["heat up", "prepare"],
        details=dict(
            level_label="A2–B1",
            ipa="/wɔːrm ʌp/",
            meanings=["Spordan önce ısınma hareketleri yapmak.", "Yemeği ısıtmak.", "Bir ortamın hareketlenmesi."],
            when="Koşudan veya maçtan önce ısınmayı, ya da soğumuş yemeği tekrar ısıtmayı anlatırken kullanılır.",
            examples=[
                ("Always warm up before running.", "Koşmadan önce mutlaka ısın."),
                ("I'll warm up the soup.", "Çorbayı ısıtayım."),
                ("The party started to warm up after ten.", "Parti saat ondan sonra hareketlenmeye başladı."),
            ],
            notes=[
                dict(
                    title="İsim hâli: warm-up",
                    text="Isınma hareketi demektir. Fiil ayrılabilir.",
                    items=[("Warm it up.", None, OK), ("a short warm-up", "Kısa bir ısınma.", None)],
                )
            ],
        ),
    ),
}
