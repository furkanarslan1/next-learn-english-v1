"use server";

import { getGrammarTopic } from "@/lib/content";
import { gradeExercises } from "@/lib/grammar";
import {
  formatWait,
  msUntil,
  PASS_RATIO,
  scheduleNext,
  scheduleRetry,
} from "@/lib/srs";
import { requireUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Saves the result of a grammar test. The answers are graded here against the
 * stored exercises, so the client can't simply report a passing score.
 * The review schedule only moves when the topic is due (or has never been
 * studied), so extra practice can't skip ahead.
 */
export async function completeGrammarTest(
  slug: string,
  answers: number[],
): Promise<{ message: string }> {
  const supabase = await createClient();
  const userId = await requireUserId(supabase);

  const topic = await getGrammarTopic(slug); // shared and cached
  if (!topic) return { message: "Sonuç kaydedilemedi." };

  const graded = gradeExercises(topic.content.exercises, answers);
  if (!graded) return { message: "Sonuç kaydedilemedi." };
  const { correct, total } = graded;

  const [{ data: row }] = await Promise.all([
    supabase
      .from("user_grammar")
      .select("stage, next_review_at, success_count")
      .eq("user_id", userId)
      .eq("topic_id", topic.id)
      .maybeSingle(),
    // A finished test counts for the streak, due or not.
    supabase.rpc("touch_streak"),
  ]);

  if (row && msUntil(row.next_review_at) > 0) {
    return {
      message: `Bu konunun tekrar zamanı henüz gelmedi (${formatWait(msUntil(row.next_review_at))}). Takvim değişmedi.`,
    };
  }

  const passed = correct / total >= PASS_RATIO;
  const stage = row?.stage ?? 0;
  const next = passed ? scheduleNext(stage) : scheduleRetry(stage);

  const { error } = await supabase.from("user_grammar").upsert({
    user_id: userId,
    topic_id: topic.id,
    stage: next.stage,
    next_review_at: next.next_review_at,
    success_count: (row?.success_count ?? 0) + (passed ? 1 : 0),
  });
  if (error) return { message: "Sonuç kaydedilemedi." };

  const when = formatWait(msUntil(next.next_review_at));
  return {
    message: passed
      ? `Tebrikler! Bu konuyu ${when} tekrar edeceksin.`
      : `Biraz daha çalışman gerek. Bu konu ${when} tekrar karşına çıkacak.`,
  };
}
