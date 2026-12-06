// "Bize yaz": a message to the team, read in the admin panel.

import Constants from "expo-constants";
import { router } from "expo-router";
import { useState } from "react";
import { Platform, TextInput, View } from "react-native";
import { Icon } from "@/components/icons";
import { Button, Card, Screen, Segments, T, Title } from "@/components/ui";
import { sendSupportMessage, SUPPORT_TOPICS, type SupportTopic } from "@/lib/api";
import { radius, space, useColors } from "@/lib/theme";

const LABEL: Record<SupportTopic, string> = { soru: "Soru", hata: "Hata", öneri: "Öneri", ödeme: "Ödeme", diğer: "Diğer" };
const LABELS = SUPPORT_TOPICS.map((t) => LABEL[t]);

export default function Support() {
  const c = useColors();
  const [topic, setTopic] = useState<SupportTopic>("soru");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      const appInfo = `${Platform.OS} ${Platform.Version} · uygulama ${Constants.expoConfig?.version ?? "?"}`;
      await sendSupportMessage(topic, message, appInfo);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gönderilemedi.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <Screen>
        <Card style={{ alignItems: "center", gap: space.md, paddingVertical: space.xxl }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.successSoft, alignItems: "center", justifyContent: "center" }}>
            <Icon name="check" size={32} color={c.success} strokeWidth={2.6} />
          </View>
          <T size={22} weight="800">Mesajın bize ulaştı</T>
          <T tone="muted" style={{ textAlign: "center" }}>
            Teşekkürler! Okuyup gereğini yapacağız. Hata bildirdiysen bir sonraki sürümde düzeltmeye çalışırız.
          </T>
          <Button title="Profile dön" variant="outline" onPress={() => router.back()} style={{ alignSelf: "stretch" }} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <Title subtitle="Soru, hata, öneri… Her mesajı okuyoruz.">Bize yaz</Title>
      <Segments options={LABELS} value={LABEL[topic]} onChange={(l) => setTopic(SUPPORT_TOPICS[LABELS.indexOf(l)])} />
      <Card level="thick">
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder={topic === "hata" ? "Ne oldu? Hangi ekrandaydın, neye bastın?" : "Mesajını yaz…"}
          placeholderTextColor={c.mutedForeground}
          multiline
          maxLength={2000}
          textAlignVertical="top"
          accessibilityLabel="Mesaj"
          style={{ minHeight: 160, color: c.foreground, fontSize: 16, lineHeight: 22, borderRadius: radius.md }}
        />
        <T size={12} tone="muted" style={{ alignSelf: "flex-end" }}>
          {message.length} / 2000
        </T>
      </Card>
      {error ? (
        <T size={14} tone="destructive" accessibilityRole="alert">
          {error}
        </T>
      ) : null}
      <Button variant="accent" title="Gönder" loading={busy} disabled={message.trim().length < 5} onPress={send} />
      <T size={13} tone="muted" style={{ textAlign: "center" }}>
        Mesajınla birlikte cihaz türü ve uygulama sürümü de gönderilir; hesap bilgilerin bizde zaten var.
      </T>
    </Screen>
  );
}
