"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isUnreachable, UNREACHABLE_MESSAGE } from "@/lib/supabase/fetch";
import { requireUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string } | undefined;
export type NicknameState = { error?: string } | undefined;

const NICKNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

/** Supabase sign-up error codes the user can act on. */
const SIGNUP_ERRORS: Record<string, string> = {
  user_already_exists: "Bu e-posta ile zaten bir hesap var.",
  email_exists: "Bu e-posta ile zaten bir hesap var.",
  weak_password: "Şifre çok zayıf. Daha güçlü bir şifre seç.",
  email_address_invalid: "Bu e-posta adresi geçersiz görünüyor.",
  // Supabase's built-in mailer only sends to the project's team members.
  email_address_not_authorized:
    "Onay e-postası bu adrese gönderilemiyor. Uygulama henüz herkese açık e-posta gönderimine hazır değil.",
  over_email_send_rate_limit:
    "Çok fazla onay e-postası gönderildi. Biraz bekleyip tekrar dene.",
  over_request_rate_limit: "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.",
  signup_disabled: "Şu an yeni kayıt alınmıyor.",
  email_provider_disabled: "Şu an e-posta ile kayıt alınmıyor.",
};

/** Only paths on this site ("/admin"), never "//evil.com" or "https://...". */
function safeNext(next: FormDataEntryValue | null) {
  const path = typeof next === "string" ? next : "";
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/";
}

export async function login(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "E-posta ve şifre gerekli." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: isUnreachable(error) ? UNREACHABLE_MESSAGE : "E-posta veya şifre hatalı." };
  }

  redirect(safeNext(formData.get("next")));
}

export async function signup(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "E-posta ve şifre gerekli." };
  }
  if (password.length < 8) {
    return { error: "Şifre en az 8 karakter olmalı." };
  }

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
    },
  });

  if (error) {
    if (isUnreachable(error)) return { error: UNREACHABLE_MESSAGE };
    const known = SIGNUP_ERRORS[error.code ?? ""];
    // Unknown failures are logged (code and message only, never the e-mail) so they
    // can be diagnosed from the server console instead of guessed.
    if (!known) console.error("signup failed:", error.code, error.status, error.message);
    return { error: known ?? "Kayıt olunamadı. Lütfen tekrar dene." };
  }

  // With email confirmation enabled there is no session yet.
  if (!data.session) {
    return { message: "Hesabını onaylamak için e-postanı kontrol et." };
  }

  // New users pick a nickname next.
  redirect("/onboarding");
}

export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "E-posta gerekli." };

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: origin ? `${origin}/auth/callback?next=/reset-password` : undefined,
  });
  // A network failure says nothing about the account, so it is safe to report.
  if (isUnreachable(error)) return { error: UNREACHABLE_MESSAGE };

  // Same answer whether or not the address has an account, so nobody can probe for accounts.
  return {
    message: "Bu e-posta ile bir hesap varsa, şifre sıfırlama bağlantısı gönderdik. Gelen kutunu kontrol et.",
  };
}

export async function updatePassword(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı." };
  if (password !== confirm) return { error: "Şifreler aynı değil." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?error=reset_failed");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return {
      error: isUnreachable(error)
        ? UNREACHABLE_MESSAGE
        : error.code === "same_password"
          ? "Yeni şifre eskisiyle aynı olamaz."
          : error.code === "weak_password"
            ? "Şifre çok zayıf. Daha güçlü bir şifre seç."
            : "Şifre güncellenemedi. Lütfen tekrar dene.",
    };
  }

  redirect("/");
}

export async function setNickname(
  _prev: NicknameState,
  formData: FormData,
): Promise<NicknameState> {
  const nickname = String(formData.get("nickname") ?? "").trim();

  if (!NICKNAME_PATTERN.test(nickname)) {
    return {
      error: "Nickname 3-20 karakter olmalı: yalnızca harf, rakam ve alt çizgi.",
    };
  }

  const supabase = await createClient();
  const userId = await requireUserId(supabase);

  const { error } = await supabase
    .from("profiles")
    .update({ username: nickname })
    .eq("id", userId);

  if (error) {
    // 23505 = unique violation
    return {
      error:
        error.code === "23505"
          ? "Bu nickname zaten alınmış."
          : "Nickname kaydedilemedi. Lütfen tekrar dene.",
    };
  }

  redirect("/");
}

export async function signout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
