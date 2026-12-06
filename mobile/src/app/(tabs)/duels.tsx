// Turn-based duels: each player answers the same 10 questions whenever they like.
// No live connection; the list refreshes when the screen opens or on pull.
// "Rastgele rakip" matches players searching at the same moment (lib/matchmaking).

import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, RefreshControl, View } from "react-native";
import { Badge, Button, Card, Divider, ErrorBox, Heading, Input, Loading, Row, Screen, T, Title } from "@/components/ui";
import { createDuel, getDuels, NICKNAME_PATTERN } from "@/lib/api";
import { duelOutcome, OUTCOME_LABEL } from "@/lib/shared";
import { IconTile } from "@/components/icons";
import { space, useColors } from "@/lib/theme";
import { refreshAll } from "@/lib/refresh";
import { useLoad } from "@/lib/use-load";
import { alertError } from "@/lib/plan";
import { SEARCH_MS, searchOpponent, type Search } from "@/lib/matchmaking";
import { useSession } from "@/lib/session";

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
      alertError("Düello açılamadı", e);
    } finally {
      setBusy(false);
    }
  };

  const { profile } = useSession();
  const hidden = profile?.nickname_visible === false;
  const [search, setSearch] = useState<Search | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const searchRef = useRef<Search | null>(null);

  // Leaving the tab stops the search (the server drops us from the queue).
  useFocusEffect(
    useCallback(
      () => () => {
        searchRef.current?.cancel();
      },
      [],
    ),
  );

  useEffect(() => {
    if (!search) return;
    const started = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(t);
  }, [search]);

  const findOpponent = async () => {
    const s = searchOpponent();
    searchRef.current = s;
    setElapsed(0);
    setSearch(s);
    try {
      const id = await s.result;
      if (id) router.push({ pathname: "/duel/[id]", params: { id } });
    } catch (e) {
      alertError("Rakip bulunamadı", e);
    } finally {
      searchRef.current = null;
      setSearch(null);
    }
  };

  const active = (data ?? []).filter((d) => d.status === "active");
  const closed = (data ?? []).filter((d) => d.status !== "active");

  return (
    <Screen top refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refreshAll().then(() => reload(true))} />}>
      <Title>Düello</Title>
      <Card>
        <T weight="700">Rastgele rakip</T>
        {search ? (
          <>
            <T size={14} tone="muted">
              Şu an rakip arayan biri aranıyor… {Math.min(elapsed, SEARCH_MS / 1000)} sn
            </T>
            <T size={13} tone="muted">
              Kimse çıkmazsa, gerçek bir oyuncunun aynı soruları çözdüğü kayıtlı oyununa karşı oynarsın.
            </T>
            <Button variant="outline" title="Vazgeç" onPress={() => search.cancel()} />
          </>
        ) : hidden ? (
          <>
            <T size={14} tone="muted">
              Nickname&apos;in gizli. Rastgele rakiplerle oynamak için Profil&apos;den &quot;Nickname&apos;im
              görünsün&quot; ayarını aç.
            </T>
            <Button variant="outline" title="Profil'e git" onPress={() => router.push("/profile")} />
          </>
        ) : (
          <>
            <T size={14} tone="muted">
              O anda düello arayan biriyle eşleş; aynı soruları ikiniz de hemen çözün.
            </T>
            <Button title="Rakip bul" onPress={findOpponent} />
          </>
        )}
      </Card>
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

const KIND_LABEL: Record<string, string> = { friend: "", random: "Rastgele rakip", replay: "Kayıtlı oyun" };

function List({ title, rows, empty }: { title: string; rows: Awaited<ReturnType<typeof getDuels>>; empty?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: space.sm }}>
      <Heading>{title}</Heading>
      {rows.length === 0 ? (
        <T tone="muted">{empty}</T>
      ) : (
        <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
          {rows.map((d, i) => {
            const outcome = duelOutcome(d);
            const tone =
              outcome === "my_turn" ? "primary" : outcome === "won" ? "success" : "muted";
            return (
              <View key={d.id}>
                {i > 0 && <Divider />}
                <Row
                  left={
                    <IconTile
                      name={outcome === "won" ? "trophy" : "bolt"}
                      color={outcome === "my_turn" || outcome === "won" ? c.primary : c.mutedForeground}
                      background={outcome === "my_turn" || outcome === "won" ? c.primarySoft : c.muted}
                      size={40}
                    />
                  }
                  title={d.opponent_nickname}
                  subtitle={[
                    KIND_LABEL[d.kind],
                    d.my_finished && d.their_finished ? `${d.my_score ?? 0} - ${d.their_score ?? 0}` : `${d.question_count} soru`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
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
