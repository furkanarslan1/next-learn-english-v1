import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Switch, View } from "react-native";
import { Badge, Button, Card, Divider, Input, Label, Row, Screen, T, Title } from "@/components/ui";
import { deleteAccount, NICKNAME_PATTERN, setNickname, setNicknameVisible } from "@/lib/api";
import { clearContentCache } from "@/lib/content";
import { remindersEnabled, setRemindersEnabled } from "@/lib/notifications";
import { loadProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { effectivePlan, PLAN_NAME } from "@/lib/shared";
import { supabase } from "@/lib/supabase";
import { space, useColors } from "@/lib/theme";
import { Icon } from "@/components/icons";

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL;

export default function Profile() {
  const c = useColors();
  const { profile, session, refreshProfile } = useSession();
  const [nickname, setValue] = useState(profile?.username ?? "");
  const [savingName, setSavingName] = useState(false);
  const [reminders, setReminders] = useState(remindersEnabled());

  const saveName = async () => {
    const value = nickname.trim();
    if (!NICKNAME_PATTERN.test(value)) {
      Alert.alert("Geçersiz nickname", "3-20 karakter: harf, rakam ve alt çizgi.");
      return;
    }
    setSavingName(true);
    try {
      await setNickname(value);
      await refreshProfile();
      Alert.alert("Kaydedildi", "Nickname güncellendi.");
    } catch (e) {
      Alert.alert("Kaydedilemedi", e instanceof Error ? e.message : "");
    } finally {
      setSavingName(false);
    }
  };

  const [visible, setVisible] = useState(profile?.nickname_visible ?? true);
  const toggleVisible = async (on: boolean) => {
    setVisible(on);
    try {
      await setNicknameVisible(on);
      await refreshProfile();
    } catch (e) {
      setVisible(!on);
      Alert.alert("Kaydedilemedi", e instanceof Error ? e.message : "");
    }
  };

  const toggleReminders = async (on: boolean) => {
    setReminders(on);
    let items: { at: string; title: string }[] = [];
    if (on) {
      try {
        items = (await loadProgress()).items.map((i) => ({ at: i.next_review_at, title: i.title }));
      } catch {
        // Scheduled on the next load instead.
      }
    }
    const granted = await setRemindersEnabled(on, items);
    if (on && !granted) {
      setReminders(false);
      await setRemindersEnabled(false);
      Alert.alert("İzin gerekli", "Hatırlatmalar için telefonun ayarlarından bildirim iznini aç.");
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      "Hesabı sil",
      "Hesabın, ilerlemen ve düelloların kalıcı olarak silinir. Bu işlem geri alınamaz.",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Kalıcı olarak sil",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAccount();
              clearContentCache();
              await setRemindersEnabled(false);
            } catch (e) {
              Alert.alert("Silinemedi", e instanceof Error ? e.message : "");
            }
          },
        },
      ],
    );

  const plan = effectivePlan(profile);
  const stats = [
    { label: "Seri", value: `${profile?.streak_count ?? 0} gün` },
    { label: "En uzun seri", value: `${profile?.streak_best ?? 0} gün` },
    { label: "Öğrenilen deste", value: String(profile?.learned_deck_ids.length ?? 0) },
    { label: "Öğrenilen kelime", value: String(profile?.learned_word_ids.length ?? 0) },
    {
      label: "Düello (G/B/M)",
      value: `${profile?.duel_wins ?? 0} / ${profile?.duel_draws ?? 0} / ${profile?.duel_losses ?? 0}`,
    },
    {
      label: "Kayıtlı oyunlar (G/B/M)",
      value: `${profile?.replay_wins ?? 0} / ${profile?.replay_draws ?? 0} / ${profile?.replay_losses ?? 0}`,
    },
  ];

  return (
    <Screen top>
      <Title>Profil</Title>
      <T tone="muted">{session?.user.email}</T>

      <Card style={{ padding: 0, gap: 0 }}>
        {stats.map((s, i) => (
          <View key={s.label}>
            {i > 0 && <Divider />}
            <Row title={s.label} right={<T weight="700">{s.value}</T>} />
          </View>
        ))}
      </Card>

      <Card style={{ padding: 0, gap: 0 }}>
        <Row
          title="Üyelik"
          subtitle={plan === "free" ? "Pro veya Gold ile daha çok deste ve sınırsız pratik" : `${PLAN_NAME[plan]} paket`}
          left={<Icon name="trophy" size={22} color={c.foreground} />}
          right={
            <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
              <Badge tone={plan === "free" ? "muted" : "success"}>{PLAN_NAME[plan]}</Badge>
              <Icon name="chevronRight" size={18} color={c.mutedForeground} />
            </View>
          }
          onPress={() => router.push("/plans")}
        />
      </Card>

      <Card>
        <Label>Nickname</Label>
        <Input
          value={nickname}
          onChangeText={setValue}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          accessibilityLabel="Nickname"
        />
        <Button
          title="Kaydet"
          variant="outline"
          loading={savingName}
          disabled={!nickname.trim() || nickname.trim() === profile?.username}
          onPress={saveName}
        />
      </Card>

      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <View style={{ flex: 1 }}>
            <T weight="700">Nickname&apos;im görünsün</T>
            <T size={14} tone="muted">
              {visible
                ? "Arkadaşların seni nickname'inle bulup düelloya çağırabilir; rastgele rakiplerle oynayabilirsin."
                : "Gizlisin: kimse seni bulamaz, rastgele rakiplerle oynayamazsın ve oyunların başkalarına gösterilmez. Arkadaşına sen meydan okuyabilirsin."}
            </T>
          </View>
          <Switch
            value={visible}
            onValueChange={toggleVisible}
            trackColor={{ true: c.primary }}
            accessibilityLabel="Nickname'im görünsün"
          />
        </View>
      </Card>

      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <View style={{ flex: 1 }}>
            <T weight="700">Tekrar hatırlatmaları</T>
            <T size={14} tone="muted">
              Tekrar zamanı gelince telefonun hatırlatır (22:00-09:00 arası sessiz).
            </T>
          </View>
          <Switch
            value={reminders}
            onValueChange={toggleReminders}
            trackColor={{ true: c.primary }}
            accessibilityLabel="Tekrar hatırlatmaları"
          />
        </View>
      </Card>

      {!!WEB_URL && (
        <Card style={{ padding: 0, gap: 0 }}>
          <Row title="Gizlilik politikası" left={<Icon name="shield" size={22} color={c.foreground} />} right={<Icon name="chevronRight" size={18} color={c.mutedForeground} />} onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/privacy`)} />
          <Divider />
          <Row title="Kullanım koşulları" left={<Icon name="doc" size={22} color={c.foreground} />} right={<Icon name="chevronRight" size={18} color={c.mutedForeground} />} onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/terms`)} />
        </Card>
      )}

      <Button variant="outline" icon={<Icon name="logout" size={20} color={c.foreground} />} title="Çıkış yap" onPress={() => void supabase.auth.signOut()} />
      <Button variant="danger" icon={<Icon name="trash" size={20} color={c.destructive} />} title="Hesabı sil" onPress={confirmDelete} />
    </Screen>
  );
}
