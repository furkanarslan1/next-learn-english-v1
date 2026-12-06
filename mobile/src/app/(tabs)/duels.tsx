// Turn-based duels: each player answers the same 10 questions whenever they like.
// No live connection; the list refreshes when the screen opens or on pull.

import { router } from "expo-router";
import { useState } from "react";
import { Alert, RefreshControl, View } from "react-native";
import { Badge, Button, Card, Divider, ErrorBox, Input, Loading, Row, Screen, T, Title } from "@/components/ui";
import { createDuel, getDuels, NICKNAME_PATTERN } from "@/lib/api";
import { duelOutcome, OUTCOME_LABEL } from "@/lib/shared";
import { space } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function Duels() {
  const { data, error, loading, reload } = useLoad(() => getDuels());
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);

  const challenge = async () => {
    const value = nickname.trim();
    if (!NICKNAME_PATTERN.test(value)) {
      Alert.alert("Geçersiz nickname", "3-20 karakter: harf, rakam ve alt çizgi.");
      return;
    }
    setBusy(true);
    try {
      const id = await createDuel(value);
      setNickname("");
      router.push({ pathname: "/duel/[id]", params: { id } });
    } catch (e) {
      Alert.alert("Düello açılamadı", e instanceof Error ? e.message : "");
    } finally {
      setBusy(false);
    }
  };

  const active = (data ?? []).filter((d) => d.status === "active");
  const closed = (data ?? []).filter((d) => d.status !== "active");

  return (
    <Screen top refreshControl={<RefreshControl refreshing={false} onRefresh={() => reload()} />}>
      <Title>Düello</Title>
      <Card>
        <T weight="700">Arkadaşına meydan oku</T>
        <T size={14} tone="muted">
          İkiniz de aynı 10 soruyu istediğiniz zaman çözersiniz. Çok doğru yapan, eşitlikte hızlı olan kazanır.
        </T>
        <Input
          value={nickname}
          onChangeText={setNickname}
          placeholder="Rakibin nickname'i"
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Rakibin nickname'i"
          onSubmitEditing={challenge}
        />
        <Button title="Meydan oku" loading={busy} disabled={!nickname.trim()} onPress={challenge} />
      </Card>

      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorBox message={error} onRetry={() => reload()} />
      ) : (
        <>
          <List title="Devam eden" rows={active} empty="Devam eden düellon yok." />
          {closed.length > 0 && <List title="Biten" rows={closed} />}
        </>
      )}
    </Screen>
  );
}

function List({ title, rows, empty }: { title: string; rows: Awaited<ReturnType<typeof getDuels>>; empty?: string }) {
  return (
    <View style={{ gap: space.sm }}>
      <T size={13} weight="700" tone="muted" style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>
        {title}
      </T>
      {rows.length === 0 ? (
        <T tone="muted">{empty}</T>
      ) : (
        <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
          {rows.map((d, i) => {
            const outcome = duelOutcome(d);
            const tone =
              outcome === "my_turn" ? "marker" : outcome === "won" ? "success" : outcome === "waiting" ? "primary" : "muted";
            return (
              <View key={d.id}>
                {i > 0 && <Divider />}
                <Row
                  title={d.opponent_nickname}
                  subtitle={
                    d.my_finished && d.their_finished
                      ? `${d.my_score ?? 0} - ${d.their_score ?? 0}`
                      : `${d.question_count} soru`
                  }
                  right={<Badge tone={tone}>{OUTCOME_LABEL[outcome]}</Badge>}
                  onPress={() => router.push({ pathname: "/duel/[id]", params: { id: d.id } })}
                />
              </View>
            );
          })}
        </Card>
      )}
    </View>
  );
}
