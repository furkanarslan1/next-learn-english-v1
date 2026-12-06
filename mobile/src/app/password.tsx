// Change the password while signed in.

import { router } from "expo-router";
import { useState } from "react";
import { Button, Card, Input, Screen, T, Title } from "@/components/ui";
import { isNetworkError, NETWORK_MESSAGE, supabase } from "@/lib/supabase";

const ERRORS: Record<string, string> = {
  same_password: "Yeni şifre eskisiyle aynı olamaz.",
  weak_password: "Şifre çok zayıf. Daha güçlü bir şifre seç.",
  reauthentication_needed: "Güvenlik için çıkış yapıp tekrar giriş yap, sonra yeniden dene.",
};

export default function Password() {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const save = async () => {
    if (password.length < 8) return setMessage({ text: "Şifre en az 8 karakter olmalı.", ok: false });
    if (password !== again) return setMessage({ text: "İki şifre aynı değil.", ok: false });
    setBusy(true);
    setMessage(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (!error) {
      setMessage({ text: "Şifren değişti.", ok: true });
      setTimeout(() => router.back(), 900);
    } else if (isNetworkError(error)) {
      setMessage({ text: NETWORK_MESSAGE, ok: false });
    } else {
      setMessage({ text: ERRORS[error.code ?? ""] ?? "Şifre değiştirilemedi. Lütfen tekrar dene.", ok: false });
    }
  };

  return (
    <Screen>
      <Title subtitle="En az 8 karakter; başka yerde kullanmadığın bir şifre seç.">Yeni şifre</Title>
      <Card level="thick">
        <Input icon="key" placeholder="Yeni şifre" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" accessibilityLabel="Yeni şifre" />
        <Input icon="key" placeholder="Yeni şifre (tekrar)" value={again} onChangeText={setAgain} secureTextEntry autoComplete="new-password" textContentType="newPassword" accessibilityLabel="Yeni şifre tekrar" onSubmitEditing={save} />
        {message ? (
          <T size={14} tone={message.ok ? "success" : "destructive"} accessibilityRole="alert">
            {message.text}
          </T>
        ) : null}
        <Button variant="accent" title="Şifreyi kaydet" loading={busy} disabled={!password || !again} onPress={save} />
      </Card>
    </Screen>
  );
}
