import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FiArrowLeft } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { getGrammarTopic } from "@/lib/content";
import { GrammarQuiz } from "./grammar-quiz";

export default function GrammarTestPage({
  params,
}: PageProps<"/grammar/[slug]/test">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Test hazırlanıyor…</p>}>
        <GrammarTest params={params} />
      </Suspense>
    </main>
  );
}

async function GrammarTest({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = await getGrammarTopic(slug); // shared and cached
  if (!topic) notFound();

  const { exercises } = topic.content;
  const backHref = `/grammar/${slug}`;

  return (
    <>
      <header className="flex items-center gap-2">
        <Button variant="ghost" size="icon" nativeButton={false} render={<Link href={backHref} aria-label="Geri" />}>
          <FiArrowLeft />
        </Button>
        <h1 className="text-xl font-semibold">{topic.title} · Test</h1>
      </header>
      {exercises.length === 0 ? (
        <p className="text-sm text-muted-foreground">Bu konu için henüz soru yok.</p>
      ) : (
        <GrammarQuiz slug={slug} exercises={exercises} backHref={backHref} />
      )}
    </>
  );
}
