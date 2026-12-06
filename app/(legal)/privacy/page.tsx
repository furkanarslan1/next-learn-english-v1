import { CONTACT_EMAIL, UPDATED } from "../legal";

export const metadata = { title: "Gizlilik Politikası" };

export default function PrivacyPage() {
  return (
    <>
      <h1>Gizlilik Politikası</h1>
      <p className="text-sm text-muted-foreground">Son güncelleme: {UPDATED}</p>

      <p>
        İngilizce Öğren (&quot;uygulama&quot;), web sitesi ve iOS/Android uygulamasıyla İngilizce kelime ve gramer
        çalışmana yardım eder. Bu metin hangi verileri, neden topladığımızı ve haklarını anlatır.
      </p>

      <h2>Topladığımız veriler</h2>
      <ul>
        <li>
          <strong>Hesap bilgileri:</strong> e-posta adresin ve şifren (şifre yalnızca şifrelenmiş biçimde saklanır).
        </li>
        <li>
          <strong>Nickname:</strong> seçtiğin kullanıcı adı. Düellolarda rakiplerine görünür.
        </li>
        <li>
          <strong>Çalışma ilerlemesi:</strong> başlattığın desteler, &quot;biliyorum&quot; dediğin kelimeler, gramer
          bölümleri ve test sonuçları, tekrar zamanları, çalışma serin ve düello sonuçların.
        </li>
      </ul>
      <p>
        Reklam göstermiyoruz, reklam veya analiz amaçlı takip yapmıyoruz, konumunu, rehberini, fotoğraflarını veya
        cihaz tanımlayıcılarını toplamıyoruz.
      </p>

      <h2>Verileri nasıl kullanıyoruz</h2>
      <ul>
        <li>Hesabına giriş yapabilmen ve ilerlemenin cihazlar arasında korunması için.</li>
        <li>Kelimeleri ve konuları doğru zamanda tekrar önerebilmek için.</li>
        <li>Düellolarda skorları karşılaştırmak için.</li>
      </ul>
      <p>Verilerini satmıyoruz ve üçüncü kişilerle pazarlama amacıyla paylaşmıyoruz.</p>

      <h2>Bildirimler</h2>
      <p>
        Mobil uygulamadaki tekrar hatırlatmaları telefonunda yerel olarak planlanır; bunun için sunucuya bir cihaz
        kimliği gönderilmez. Hatırlatmaları uygulamanın Profil ekranından veya telefonunun ayarlarından
        kapatabilirsin.
      </p>

      <h2>Verilerin saklandığı yer</h2>
      <p>
        Veriler, barındırma ve veritabanı hizmet sağlayıcımız Supabase üzerinde saklanır. Bağlantılar şifrelidir
        (HTTPS). Kelime ve gramer içeriği, daha hızlı açılması için telefonunda önbelleğe alınabilir.
      </p>

      <h2>Hesabın silinmesi</h2>
      <p>
        Hesabını istediğin zaman Profil ekranındaki &quot;Hesabı sil&quot; seçeneğiyle silebilirsin. Hesabın, ilerlemen
        ve düelloların kalıcı olarak silinir. Rakibinin listesinde o düello &quot;iptal&quot; olarak görünür.
      </p>

      <h2>Çocuklar</h2>
      <p>Uygulama 13 yaşından küçük çocuklara yönelik değildir ve bilerek onlardan veri toplamayız.</p>

      <h2>Hakların</h2>
      <p>
        KVKK ve GDPR kapsamında verilerine erişme, düzeltilmesini veya silinmesini isteme hakkın vardır. Nickname&apos;ini
        uygulamadan değiştirebilir, hesabını uygulamadan silebilirsin.
      </p>

      {CONTACT_EMAIL && (
        <>
          <h2>İletişim</h2>
          <p>
            Sorular için: <a className="font-semibold text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </>
      )}
    </>
  );
}
