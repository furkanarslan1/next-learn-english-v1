import { Link } from "expo-router";
import { View } from "react-native";
import { AuthForm } from "@/components/auth-form";
import { Screen, T } from "@/components/ui";
import { isNetworkError, NETWORK_MESSAGE, supabase } from "@/lib/supabase";
import { space, useColors } from "@/lib/theme";

export default function Login() {
  const c = useColors();
  return (
    <Screen top>
      <View style={{ alignItems: "center", gap: space.md, paddingVertical: space.xl }}>
        {/* The app's mark: a small ruled index card. */}
        <View
          style={{
            width: 64,
            height: 48,
            borderRadius: 8,
            backgroundColor: c.card,
            borderWidth: 1,
            borderColor: c.border,
            borderLeftWidth: 4,
            borderLeftColor: c.destructive,
            transform: [{ rotate: "-6deg" }],
          }}
        />
        <T size={30} weight="800">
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
