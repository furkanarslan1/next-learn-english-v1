// Plans: Ücretsiz / Pro / Gold. Buying goes through the App Store or Google Play
// (lib/purchases); the server then saves the plan on the profile.

import { Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, View } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";
import { Icon } from "@/components/icons";
import { Badge, Button, Card, ErrorBox, Loading, Screen, Segments, T, Title } from "@/components/ui";
import { getPlan } from "@/lib/plan";
import { useSession } from "@/lib/session";
import { buy, getPackages, purchasesAvailable, restore, type PackageId } from "@/lib/purchases";
import { PLAN_FEATURES, PLAN_NAME, PLAN_ORDER, PLAN_PRICE, type Plan } from "@/lib/shared";
import { space, useColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/$/, "");
const PERIODS = ["Aylık", "Yıllık"] as const;
type Period = (typeof PERIODS)[number];
const TO: Record<Plan, string> = { free: "Ücretsiz pakete", pro: "Pro'ya", gold: "Gold'a" };

async function load() {
  const plan = await getPlan();
  let packages: Partial<Record<PackageId, PurchasesPackage>> = {};
  if (purchasesAvailable) {
    try {
      packages = await getPackages();
    } catch {
      // Store unreachable: prices fall back to the list prices, buying is off.
    }
  }
  return { plan, packages };
}

export default function Plans() {
  const c = useColors();
  const { data, error, loading, reload } = useLoad(load);
  const { refreshProfile } = useSession();
  const [period, setPeriod] = useState<Period>("Yıllık");
  const [busy, setBusy] = useState<string | null>(null);
  // Why the user was sent here (a locked feature), shown on top.
  const { reason } = useLocalSearchParams<{ reason?: string }>();

  const title = <Stack.Screen options={{ title: "Paketler" }} />;
  if (loading && !data) return <Screen>{title}<Loading /></Screen>;
  if (error && !data) return <Screen>{title}<ErrorBox message={error} onRetry={() => reload()} /></Screen>;
  if (!data) return null;

  const run = async (key: string, action: () => Promise<unknown>, done: string) => {
    setBusy(key);
    try {
      const result = await action();
      if (result !== false) {
        Alert.alert(done);
        await Promise.all([reload(true), refreshProfile()]);
      }
    } catch (e) {
      Alert.alert("Olmadı", e instanceof Error ? e.message : "");
    } finally {
      setBusy(null);
    }
  };

  const yearly = period === "Yıllık";
  const current = data.plan;

  return (
    <Screen>
      {title}
      {reason ? (
        <Card style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <Icon name="lock" size={22} color={c.primary} />
          <T style={{ flex: 1 }}>{reason}</T>
        </Card>
      ) : null}
      <Title subtitle="Daha çok deste, sınırsız pratik ve tüm gramer konuları.">Paketini seç</Title>
      <Segments options={PERIODS} value={period} onChange={setPeriod} />

      {PLAN_ORDER.map((plan) => {
        const paid = plan !== "free";
        const id = paid ? (`${plan}_${yearly ? "yearly" : "monthly"}` as PackageId) : null;
        const pkg = id ? data.packages[id] : undefined;
        const price = paid
          ? (pkg?.product.priceString ?? PLAN_PRICE[plan as Exclude<Plan, "free">][yearly ? "yearly" : "monthly"])
          : "₺0";
        const isCurrent = plan === current;
        const highlight = plan === "pro";
        return (
          <Card
            key={plan}
            style={[{ gap: space.md }, highlight && { borderWidth: 2, borderColor: c.primary }]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
              <T size={22} weight="800" style={{ flex: 1 }}>
                {PLAN_NAME[plan]}
              </T>
              {isCurrent ? <Badge tone="success">Şu anki paketin</Badge> : highlight ? <Badge tone="primary">En çok seçilen</Badge> : null}
            </View>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
              <T size={30} weight="800">
                {price}
              </T>
              {paid && <T tone="muted">{yearly ? "/ yıl" : "/ ay"}</T>}
            </View>
            <View style={{ gap: space.sm }}>
              {PLAN_FEATURES[plan].map((f) => (
                <View key={f} style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
                  <Icon name="check" size={18} color={c.success} strokeWidth={2.4} />
                  <T style={{ flex: 1 }}>{f}</T>
                </View>
              ))}
            </View>
            {/* Only upgrades here; a downgrade is done in the store's subscription settings. */}
            {paid && PLAN_ORDER.indexOf(plan) > PLAN_ORDER.indexOf(current) && (
              <Button
                variant={highlight ? "primary" : "outline"}
                title={pkg ? `${TO[plan]} geç` : "Yakında"}
                disabled={!pkg || busy !== null}
                loading={busy === id}
                onPress={() => pkg && run(id!, () => buy(pkg), `${PLAN_NAME[plan]} paketin açıldı. İyi çalışmalar!`)}
              />
            )}
          </Card>
        );
      })}

      {purchasesAvailable ? (
        <Button
          variant="ghost"
          title="Satın alımları geri yükle"
          loading={busy === "restore"}
          disabled={busy !== null}
          onPress={() => run("restore", restore, "Satın alımların kontrol edildi.")}
        />
      ) : (
        <Card>
          <T tone="muted">
            Satın alma şu an bu sürümde açık değil. App Store ve Google Play sürümlerinde paketini buradan
            yükseltebileceksin.
          </T>
        </Card>
      )}

      <T size={13} tone="muted">
        Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı ücretle otomatik yenilenir. Ödeme App Store
        veya Google Play hesabından alınır; aboneliğini mağaza hesap ayarlarından yönetebilir ve iptal edebilirsin.
        İptal edersen dönem sonuna kadar paketin açık kalır; başladığın desteler ve konular hiçbir zaman silinmez.
      </T>
      {!!WEB_URL && (
        <View style={{ flexDirection: "row", gap: space.lg }}>
          <T size={13} weight="600" tone="primary" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/terms`)}>
            Kullanım koşulları
          </T>
          <T size={13} weight="600" tone="primary" onPress={() => WebBrowser.openBrowserAsync(`${WEB_URL}/privacy`)}>
            Gizlilik politikası
          </T>
        </View>
      )}
    </Screen>
  );
}
