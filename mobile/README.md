# İngilizce Öğren: mobil uygulama (Expo)

iOS ve Android uygulaması. Web uygulamasıyla aynı Supabase projesini ve aynı veritabanı
fonksiyonlarını kullanır; tekrar takvimi, test puanlama, seri ve düello kuralları
veritabanındadır. Saf TypeScript mantığı (`../lib`: srs, quiz, grammar, streak, duel, reminders)
iki uygulamada ortaktır (`src/lib/shared.ts`).

## Çalıştırma

```bash
cd mobile
npm install
cp .env.example .env.local   # değerleri doldur (web'in NEXT_PUBLIC_SUPABASE_* değerleriyle aynı)
npx expo start               # telefonda Expo Go ile QR kodu okut
```

Yerel bildirimler Expo Go'da da çalışır.

## Maliyet (ücretsiz plan)

- Kelime ve gramer içeriği telefonda 24 saat önbellekte tutulur (`src/lib/content.ts`).
  Aşağı çekerek yenilemek önbelleği temizler.
- Ekran açılınca yalnızca kullanıcının küçük ilerleme satırları okunur.
- Hatırlatmalar telefonda planlanan yerel bildirimlerdir: sunucu, push servisi veya cron yok.
- Düellolar sırayla oynanır; Realtime bağlantısı yok.

## Mağazaya çıkış

1. `app.json` içindeki `ios.bundleIdentifier` ve `android.package` değerini kendi
   kimliğinle değiştir (şu an `com.ingilizceogren.app`). Mağazaya ilk yüklemeden sonra
   değiştirilemez.
2. `.env.local` içinde `EXPO_PUBLIC_WEB_URL` değerini web sitenin adresine ayarla. Gizlilik
   politikası (`/privacy`) ve kullanım koşulları (`/terms`) oradan açılır. Web'de
   `NEXT_PUBLIC_CONTACT_EMAIL` ile iletişim adresini göster (mağazalar istiyor).
3. EAS: `npm i -g eas-cli`, `eas login`, `eas init`, sonra
   - `eas build --platform ios --profile production`
   - `eas build --platform android --profile production`
   - `eas submit -p ios` / `eas submit -p android`
   EAS build ortam değişkenlerini `.env.local`'dan okumaz: `eas env:create` ile
   `EXPO_PUBLIC_*` değerlerini ekle.
4. Mağaza bilgileri:
   - Gizlilik politikası adresi: `<web>/privacy`
   - Hesap silme: uygulamada Profil > Hesabı sil (Apple ve Google bunu şart koşar).
   - Apple ile giriş gerekmez: uygulamada üçüncü taraf giriş (Google vb.) yok.
   - Şifreleme beyanı: `usesNonExemptEncryption: false` ayarlı.
   - Veri güvenliği formu (Google) / App Privacy (Apple): e-posta, kullanıcı adı ve uygulama
     içi etkinlik (ilerleme) toplanır; hesap işlevi için kullanılır, takip yok, paylaşım yok.
5. Ekran görüntüleri: simülatörde veya telefonda Bugün, kelime kartı, gramer bölümü,
   düello ve profil ekranlarından alınır (iPhone 6.9" ve Android telefon boyutları).
