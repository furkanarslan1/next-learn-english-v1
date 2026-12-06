"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminError, parseWordForm, type WordFormValues } from "@/lib/admin-card";
import { CONTENT_TAG } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";

// Every write goes through an admin_* database function, which checks the admin
// itself; these actions only translate the form and the errors.

export type AdminState = { error?: string; existingId?: number; message?: string } | undefined;

const FIELDS: (keyof WordFormValues)[] = [
  "english", "turkish", "level", "part_of_speech", "synonyms",
  "level_label", "ipa", "meanings", "when", "examples", "notes",
];

export async function saveWord(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as WordFormValues;
  const id = Number(formData.get("id")) || null;
  const deckId = Number(formData.get("deck_id")) || null;

  let word;
  try {
    word = parseWordForm(values);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (!deckId) return { error: "Bir deste seç." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_save_word", { p_id: id, p_word: word, p_deck_id: deckId });
  if (error) return adminError(error.message);

  updateTag(CONTENT_TAG);
  if (!id) redirect(`/admin/words/${data}?saved=1`);
  return { message: "Kaydedildi." };
}

/** For the "add word" form: the id of a word with the same English text, if any. */
export async function findWord(english: string): Promise<number | null> {
  const text = english.trim().replace(/\s+/g, " ");
  if (!text) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("words")
    .select("id")
    .ilike("english", text.replace(/[\\%_]/g, (c) => `\\${c}`))
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}

export async function deleteWord(id: number): Promise<AdminState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_word", { p_id: id });
  if (error) return adminError(error.message);
  updateTag(CONTENT_TAG);
  redirect("/admin?deleted=1");
}

export async function saveDeck(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const id = Number(formData.get("id")) || null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_save_deck", {
    p_id: id,
    p_title: String(formData.get("title") ?? ""),
    p_level: String(formData.get("level") ?? ""),
  });
  if (error) return adminError(error.message);
  updateTag(CONTENT_TAG);
  return { message: id ? "Deste güncellendi." : "Deste eklendi." };
}

export async function deleteDeck(id: number): Promise<AdminState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_deck", { p_id: id });
  if (error) return adminError(error.message);
  updateTag(CONTENT_TAG);
  return { message: "Deste silindi." };
}

/** Gives a user a plan (free hands it back to the store). Empty date = no end. */
export async function setPlan(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const until = String(formData.get("until") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_plan", {
    p_user: String(formData.get("user") ?? ""),
    p_plan: String(formData.get("plan") ?? ""),
    // End of that day in Turkey.
    p_until: until ? `${until}T23:59:59+03:00` : null,
  });
  if (error) return adminError(error.message);
  revalidatePath("/admin/users");
  return { message: "Paket güncellendi." };
}

export async function resolveMessage(id: number, resolved: boolean): Promise<AdminState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_resolve_message", { p_id: id, p_resolved: resolved });
  if (error) return adminError(error.message);
  revalidatePath("/admin/messages");
  return { message: resolved ? "Çözüldü olarak işaretlendi." : "Tekrar açıldı." };
}

export async function deleteMessage(id: number): Promise<AdminState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_message", { p_id: id });
  if (error) return adminError(error.message);
  revalidatePath("/admin/messages");
  return { message: "Silindi." };
}
