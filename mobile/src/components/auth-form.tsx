import { useState } from "react";
import { View } from "react-native";
import { Button, Input, Label, T } from "@/components/ui";
import { space } from "@/lib/theme";

/** E-mail + password form shared by login and sign-up. */
export function AuthForm({
  submitLabel,
  onSubmit,
  newPassword,
}: {
  submitLabel: string;
  /** Returns a message to show: "✓ ..." for success, anything else is an error. */
  onSubmit: (email: string, password: string) => Promise<string | null>;
  newPassword?: boolean;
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
      <View style={{ gap: space.xs }}>
        <Label>E-posta</Label>
        <Input
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          accessibilityLabel="E-posta"
        />
      </View>
      <View style={{ gap: space.xs }}>
        <Label>Şifre</Label>
        <Input
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={newPassword ? "new-password" : "current-password"}
          textContentType={newPassword ? "newPassword" : "password"}
          accessibilityLabel="Şifre"
          onSubmitEditing={submit}
        />
      </View>
      {!!message && (
        <T size={14} tone={message.startsWith("✓") ? "success" : "destructive"} accessibilityRole="alert">
          {message.replace(/^✓ /, "")}
        </T>
      )}
      <Button title={submitLabel} loading={busy} disabled={!email || !password} onPress={submit} />
    </View>
  );
}
