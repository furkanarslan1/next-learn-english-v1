"use server";

import { getGrammarTopic } from "@/lib/content";
import { formatWait, msUntil } from "@/lib/srs";
import { requireUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

type TestResult = { passed: boolean; scheduled: boolean; next_review_at: string };

/**
 * Saves a grammar test. Grading and scheduling happen in complete_grammar_test()
 * in the database (shared with the mobile app), so the client can't report a
 * passing score and extra practice before the review time doesn't move the schedule.
 */
export async function completeGrammarTest(
  slug: string,
  answers: number[],
): Promise<{ message: string }> {
  const supabase = await createClient();
  await requireUserId(supabase);

  const topic = await getGrammarTopic(slug); // shared and cached
  if (!topic) return { message: "Sonuç kaydedilemedi." };

  const { data, error } = await supabase.rpc("complete_grammar_test", {
    p_topic_id: topic.id,
    p_answers: answers,
  });
  if (error || !data) return { message: "Sonuç kaydedilemedi." };

  const r = data as TestResult;
  const when = formatWait(msUntil(r.next_review_at));
  if (!r.scheduled) {
    return { message: `Bu konunun tekrar zamanı henüz gelmedi (${when}). Takvim değişmedi.` };
  }
  return {
    message: r.passed
      ? `Tebrikler! Bu konuyu ${when} tekrar edeceksin.`
      : `Biraz daha çalışman gerek. Bu konu ${when} tekrar karşına çıkacak.`,
  };
}
