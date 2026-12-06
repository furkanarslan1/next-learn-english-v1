// "Zorlandıklarım": the words the user keeps struggling with, from all active
// decks, as cards to look through and as practice games. Practice only: the
// review schedule changes in the decks themselves.

import { router, Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Icon, IconTile } from "@/components/icons";
import { SwipeCard } from "@/components/swipe-card";
import { Button, Card, ErrorBox, IconButton, Loading, Screen, T } from "@/components/ui";
import { WordCard } from "@/components/word-card";
import { getUserDecks } from "@/lib/api";
import { getHardWords } from "@/lib/hard-words";
import { getPlan } from "@/lib/plan";
import { space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function HardWords() {
  const c = useColors();
  const { data, error, loading, reload } = useLoad(async () =>
    (await getPlan()) === "free" ? null : getHardWords(await getUserDecks()),
  );
  const [index, setIndex] = useState(0);

  const title = <Stack.Screen options={{ title: "Zorlandıklarım" }} />;
  if (loading && !data) return <Screen>{title}<Loading /></Screen>;
  if (error && !data) return <Screen>{title}<ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (data === null) {
    return (
      <Screen>
        {title}
        <Card style={{ alignItems: "center", gap: space.md, paddingVertical: space.xxl }}>
          <IconTile name="lock" color={c.primaryText} background={c.primarySoft} size={56} />
          <T size={20} weight="800" style={{ textAlign: "center" }}>
            Pro özelliği
          </T>
          <T tone="muted" style={{ textAlign: "center" }}>
            Zorlandığın kelimeleri toplayıp onlarla pratik yapmak Pro ve Gold paketlerde açık.
          </T>
          <Button style={{ alignSelf: "stretch" }} title="Paketleri gör" onPress={() => router.push("/plans")} />
        </Card>
      </Screen>
    );
  }
  const words = data ?? [];

  if (words.length === 0) {
    return (
      <Screen>
        {title}
        <Card style={{ alignItems: "center", gap: space.md, paddingVertical: space.xxl }}>
          <IconTile name="sparkle" color={c.success} background={c.successSoft} size={56} />
          <T size={20} weight="800" style={{ textAlign: "center" }}>
            Zorlandığın kelime yok
          </T>
          <T tone="muted" style={{ textAlign: "center" }}>
            Bir desteyi çalıştıktan sonra &quot;Biliyorum&quot; demediğin kelimeler burada toplanır.
          </T>
          <Button style={{ alignSelf: "stretch" }} title="Kelimelere dön"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/words"))} />
        </Card>
      </Screen>
    );
  }

  const summary = index >= words.length;
  const word = words[Math.min(index, words.length - 1)];
  const practice = (mode: string) => router.push({ pathname: "/quiz", params: { source: "hard", mode } });

  if (summary) {
    return (
      <Screen>
        {title}
        <Card style={{ gap: space.md }}>
          <T size={22} weight="800">
            Hepsine baktın
          </T>
          <T tone="muted">Şimdi bu {words.length} kelimeyle oyna; tekrar ettikçe kalıcı olur.</T>
          <Button title="Eşleştirme" onPress={() => practice("match")} />
          <Button variant="outline" title="Boşluk doldurma" onPress={() => practice("fill")} />
          <Button variant="outline" title="Doğru / Yanlış" onPress={() => practice("tf")} />
          <Button variant="ghost" title="Kartlara baştan bak" onPress={() => setIndex(0)} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen
      scrollKey={index}
      footer={
        <>
          <IconButton
            label="Önceki kart"
            icon={<Icon name="chevronLeft" size={22} color={c.foreground} strokeWidth={2.2} />}
            disabled={index === 0}
            onPress={() => setIndex((i) => Math.max(0, i - 1))}
          />
          <View style={{ flex: 1, alignItems: "center" }}>
            <T weight="700">
              {index + 1} / {words.length}
            </T>
          </View>
          <IconButton
            dark
            label="Sonraki kart"
            icon={<Icon name="chevronRight" size={22} color={c.inkForeground} strokeWidth={2.2} />}
            onPress={() => setIndex((i) => i + 1)}
          />
        </>
      }
    >
      {title}
      <SwipeCard
        key={word.id}
        canGoBack={index > 0}
        onSwipe={(direction) => setIndex((i) => (direction === "next" ? i + 1 : Math.max(0, i - 1)))}
      >
        <WordCard word={word} known={false} />
      </SwipeCard>
    </Screen>
  );
}
