import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Input, T } from "@/components/ui";
import { isNetworkError, NETWORK_MESSAGE, supabase } from "@/lib/supabase";

// The reset link opens the web app's "new password" page.
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL;

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const send = async () => {
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: WEB_URL ? `${WEB_URL}/auth/callback?next=/reset-password` : undefined,
    });
    setBusy(false);
    // Same answer whether or not the address has an account.
    setMessage(
      isNetworkError(error)
        ? { text: NETWORK_MESSAGE, ok: false }
        : {
            text: "Bu e-posta ile bir hesap varsa, şifre sıfırlama bağlantısı gönderdik. Gelen kutunu kontrol et.",
            ok: true,
          },
    );
  };

  return (
    <AuthShell
      back
      eyebrow="Şifre sıfırlama"
      title={"Şifreni mi\nunuttun?"}
      subtitle="E-posta adresini yaz, yeni şifre belirleme bağlantısını gönderelim."
    >
      <Input
        icon="mail"
        placeholder="E-posta"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        accessibilityLabel="E-posta"
        onSubmitEditing={send}
      />
      {!!message && (
        <T size={14} tone={message.ok ? "success" : "destructive"} accessibilityRole="alert">
          {message.text}
        </T>
      )}
      <Button variant="accent" title="Bağlantı gönder" loading={busy} disabled={!email} onPress={send} />
    </AuthShell>
  );
}
