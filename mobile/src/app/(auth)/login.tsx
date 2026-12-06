import { router } from "expo-router";
import { Pressable } from "react-native";
import { AuthForm } from "@/components/auth-form";
import { AuthShell, AuthSwitch } from "@/components/auth-shell";
import { T } from "@/components/ui";
import { isNetworkError, NETWORK_MESSAGE, supabase } from "@/lib/supabase";

export default function Login() {
  return (
    <AuthShell
      eyebrow="İngilizce Öğren"
      title={"Kelimeler artık\nsende kalsın."}
      subtitle="Her kelime, tam unutmak üzereyken karşına çıkar."
      footer={<AuthSwitch text="Hesabın yok mu?" action="Kayıt ol" onPress={() => router.push("/signup")} />}
    >
      <AuthForm
        submitLabel="Giriş yap"
        below={
          <Pressable onPress={() => router.push("/forgot")} accessibilityRole="link" hitSlop={8} style={{ alignSelf: "flex-end" }}>
            <T size={14} tone="primary" weight="600">
              Şifremi unuttum
            </T>
          </Pressable>
        }
        onSubmit={async (email, password) => {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (!error) return null; // the root layout switches to the app
          return isNetworkError(error) ? NETWORK_MESSAGE : "E-posta veya şifre hatalı.";
        }}
      />
    </AuthShell>
  );
}
