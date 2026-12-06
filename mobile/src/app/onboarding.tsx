import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Input, T } from "@/components/ui";
import { NICKNAME_PATTERN, setNickname } from "@/lib/api";
import { useSession } from "@/lib/session";
import { setTourPending } from "@/lib/tour";

export default function Onboarding() {
  const { refreshProfile } = useSession();
  const [nickname, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const value = nickname.trim();
    if (!NICKNAME_PATTERN.test(value)) {
      setError("Nickname 3-20 karakter olmalı: yalnızca harf, rakam ve alt çizgi.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await setNickname(value);
      setTourPending(true); // a new player: the welcome tour comes next
      await refreshProfile(); // the root layout then opens the tour
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Son bir adım"
      title={"Sana ne\ndiyelim?"}
      subtitle="Düellolarda ve arkadaşlarının listesinde bu isimle görüneceksin."
    >
      <Input
        icon="user"
        placeholder="nickname"
        value={nickname}
        onChangeText={setValue}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        accessibilityLabel="Nickname"
        onSubmitEditing={save}
      />
      <T size={13} tone="muted">
        3-20 karakter: harf, rakam ve alt çizgi. İstersen profilinden gizleyebilirsin.
      </T>
      {error && (
        <T size={14} tone="destructive" accessibilityRole="alert">
          {error}
        </T>
      )}
      <Button variant="accent" title="Devam et" loading={busy} disabled={!nickname} onPress={save} />
    </AuthShell>
  );
}
