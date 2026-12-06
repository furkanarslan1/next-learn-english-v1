import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { AuthForm } from "@/components/auth-form";
import { AuthShell, AuthSwitch } from "@/components/auth-shell";
import { T } from "@/components/ui";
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
  const open = (path: string) => WEB_URL && void WebBrowser.openBrowserAsync(`${WEB_URL}${path}`);
  return (
    <AuthShell
      back
      eyebrow="Ücretsiz başla"
      title={"Hafızan için\nbir hesap aç."}
      subtitle="İlerlemen, destelerin ve düelloların her cihazda seninle."
      footer={<AuthSwitch text="Zaten hesabın var mı?" action="Giriş yap" onPress={() => router.back()} />}
    >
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
      <T size={13} tone="muted" style={{ textAlign: "center", lineHeight: 19 }}>
        Kayıt olarak{" "}
        <T size={13} tone="primary" weight="600" onPress={() => open("/terms")}>
          Kullanım koşullarını
        </T>{" "}
        ve{" "}
        <T size={13} tone="primary" weight="600" onPress={() => open("/privacy")}>
          Gizlilik politikasını
        </T>{" "}
        kabul etmiş olursun.
      </T>
    </AuthShell>
  );
}
