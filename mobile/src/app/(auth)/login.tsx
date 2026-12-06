import { Link } from "expo-router";
import { Image, View } from "react-native";
import { AuthForm } from "@/components/auth-form";
import { Screen, T } from "@/components/ui";
import { isNetworkError, NETWORK_MESSAGE, supabase } from "@/lib/supabase";
import { space, useColors } from "@/lib/theme";

export default function Login() {
  const c = useColors();
  return (
    <Screen top>
      <View style={{ alignItems: "center", gap: space.md, paddingVertical: space.xl }}>
        <Image
          source={require("../../../assets/images/icon.png")}
          style={{ width: 88, height: 88, borderRadius: 22, borderCurve: "continuous", borderWidth: 1, borderColor: c.border }}
          accessibilityIgnoresInvertColors
        />
        <T size={32} weight="800" style={{ letterSpacing: -0.8 }}>
          İngilizce Öğren
        </T>
        <T tone="muted" style={{ textAlign: "center" }}>
          Kelimeler, tam unutmak üzereyken karşına çıkar.
        </T>
      </View>

      <AuthForm
        submitLabel="Giriş yap"
        onSubmit={async (email, password) => {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (!error) return null; // the root layout switches to the app
          return isNetworkError(error) ? NETWORK_MESSAGE : "E-posta veya şifre hatalı.";
        }}
      />

      <View style={{ gap: space.lg, alignItems: "center", paddingTop: space.sm }}>
        <Link href="/forgot">
          <T tone="primary" weight="600">
            Şifremi unuttum
          </T>
        </Link>
        <Link href="/signup">
          <T tone="muted">
            Hesabın yok mu? <T tone="primary" weight="700">Kayıt ol</T>
          </T>
        </Link>
      </View>
    </Screen>
  );
}
