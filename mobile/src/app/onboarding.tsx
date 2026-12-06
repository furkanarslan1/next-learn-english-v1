import { useState } from "react";
import { View } from "react-native";
import { Button, Input, Label, Screen, T } from "@/components/ui";
import { NICKNAME_PATTERN, setNickname } from "@/lib/api";
import { useSession } from "@/lib/session";
import { space } from "@/lib/theme";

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
      await refreshProfile(); // the root layout then opens the app
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <T tone="muted">Benzersiz bir nickname seç. Düellolarda bu isimle görüneceksin.</T>
      <View style={{ gap: space.xs }}>
        <Label>Nickname</Label>
        <Input
          value={nickname}
          onChangeText={setValue}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          accessibilityLabel="Nickname"
          onSubmitEditing={save}
        />
        <T size={13} tone="muted">
          3-20 karakter: harf, rakam ve alt çizgi.
        </T>
      </View>
      {error && (
        <T size={14} tone="destructive" accessibilityRole="alert">
          {error}
        </T>
      )}
      <Button title="Devam et" loading={busy} disabled={!nickname} onPress={save} />
    </Screen>
  );
}
