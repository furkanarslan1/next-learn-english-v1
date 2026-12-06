import { CONTACT_EMAIL, UPDATED } from "../legal";

export const metadata = { title: "Kullanım Koşulları" };

export default function TermsPage() {
  return (
    <>
      <h1>Kullanım Koşulları</h1>
      <p className="text-sm text-muted-foreground">Son güncelleme: {UPDATED}</p>

      <p>İngilizce Öğren&apos;i kullanarak aşağıdaki koşulları kabul etmiş olursun.</p>

      <h2>Hizmet</h2>
      <p>
        Uygulama ücretsizdir ve olduğu gibi sunulur. İçeriği doğru tutmaya çalışırız ama hatasız olacağını veya
        hizmetin kesintisiz çalışacağını garanti etmeyiz. Özellikleri zamanla değiştirebiliriz.
      </p>

      <h2>Hesabın</h2>
      <ul>
        <li>Hesabının ve şifrenin güvenliğinden sen sorumlusun.</li>
        <li>Başkasını taklit eden, hakaret veya küfür içeren nickname&apos;ler kullanamazsın.</li>
        <li>Düello sistemini otomatik araçlarla veya hile yaparak kullanamazsın.</li>
      </ul>
      <p>Bu kurallara uymayan hesapları kapatabiliriz.</p>

      <h2>Hesabı silme</h2>
      <p>Hesabını istediğin zaman Profil ekranından silebilirsin.</p>

      <h2>Değişiklikler</h2>
      <p>Bu koşulları güncelleyebiliriz; önemli değişiklikleri uygulamada duyururuz.</p>

      {CONTACT_EMAIL && (
        <>
          <h2>İletişim</h2>
          <p>
            <a className="font-semibold text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </>
      )}
    </>
  );
}
