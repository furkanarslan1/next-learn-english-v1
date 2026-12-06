"use server";

import { redirect } from "next/navigation";
import { requireUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { error?: string; message?: string } | undefined;

const NICKNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

export async function updateNickname(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  if (!NICKNAME_PATTERN.test(nickname)) {
    return { error: "Nickname 3-20 karakter olmalı: yalnızca harf, rakam ve alt çizgi." };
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
  return { message: "Nickname güncellendi." };
}

/** Permanently deletes the account and all of its data. */
export async function deleteAccount(): Promise<{ error: string } | undefined> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "Hesap silinemedi. Lütfen tekrar dene." };

  await supabase.auth.signOut();
  redirect("/login?deleted=1");
}
