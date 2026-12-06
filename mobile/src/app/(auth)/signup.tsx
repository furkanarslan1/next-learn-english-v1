import { AuthForm } from "@/components/auth-form";
import { Screen, T } from "@/components/ui";
import { isNetworkError, NETWORK_MESSAGE, supabase } from "@/lib/supabase";

// The confirmation link in the e-mail opens the web app, which confirms the
// address; then the user comes back here and signs in.
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL;

const ERRORS: Record<string, string> = {
  user_already_exists: "Bu e-posta ile zaten bir hesap var.",
  email_exists: "Bu e-posta ile zaten bir hesap var.",
  weak_password: "Şifre çok zayıf. Daha güçlü bir şifre seç.",
  email_address_invalid: "Bu e-posta adresi geçersiz görünüyor.",
  over_email_send_rate_limit: "Çok fazla e-posta gönderildi. Biraz bekleyip tekrar dene.",
  over_request_rate_limit: "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.",
  signup_disabled: "Şu an yeni kayıt alınmıyor.",
};

export default function Signup() {
  return (
    <Screen>
      <T tone="muted">Ücretsiz bir hesap aç. Sonra düellolarda görünecek bir nickname seçeceksin.</T>
      <AuthForm
        newPassword
        submitLabel="Kayıt ol"
        onSubmit={async (email, password) => {
          if (password.length < 8) return "Şifre en az 8 karakter olmalı.";
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: WEB_URL ? { emailRedirectTo: `${WEB_URL}/auth/callback` } : undefined,
          });
          if (error) {
            if (isNetworkError(error)) return NETWORK_MESSAGE;
            return ERRORS[error.code ?? ""] ?? "Kayıt olunamadı. Lütfen tekrar dene.";
          }
          // With e-mail confirmation on there is no session yet.
          return data.session ? null : "✓ Hesabını onaylamak için e-postanı kontrol et, sonra giriş yap.";
        }}
      />
    </Screen>
  );
}
