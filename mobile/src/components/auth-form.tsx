import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Button, Input, T } from "@/components/ui";
import { space } from "@/lib/theme";

/** E-mail + password form shared by login and sign-up. */
export function AuthForm({
  submitLabel,
  onSubmit,
  newPassword,
  below,
}: {
  submitLabel: string;
  /** Returns a message to show: "✓ ..." for success, anything else is an error. */
  onSubmit: (email: string, password: string) => Promise<string | null>;
  newPassword?: boolean;
  /** Shown between the fields and the button (e.g. "Şifremi unuttum"). */
  below?: ReactNode;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async () => {
    if (!email || !password || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await onSubmit(email.trim(), password));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.md }}>
      <Input
        icon="mail"
        placeholder="E-posta"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        accessibilityLabel="E-posta"
      />
      <Input
        icon="key"
        placeholder={newPassword ? "Şifre (en az 8 karakter)" : "Şifre"}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={newPassword ? "new-password" : "current-password"}
        textContentType={newPassword ? "newPassword" : "password"}
        returnKeyType="go"
        accessibilityLabel="Şifre"
        onSubmitEditing={submit}
      />
      {below}
      {!!message && (
        <T size={14} tone={message.startsWith("✓") ? "success" : "destructive"} accessibilityRole="alert">
          {message.replace(/^✓ /, "")}
        </T>
      )}
      <Button
        variant="accent"
        title={submitLabel}
        loading={busy}
        disabled={!email || !password}
        onPress={submit}
        style={{ marginTop: space.xs }}
      />
    </View>
  );
}
