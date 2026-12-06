export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-4">
      <div className="flex flex-col items-center gap-4 text-center">
        {/* A tiny ruled index card: the app's mark. */}
        <span aria-hidden className="index-card block h-12 w-16 -rotate-6 rounded-md" />
        <div>
          <p className="font-display text-3xl font-bold tracking-tight [font-stretch:85%]">
            İngilizce Öğren
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelimeler, tam unutmak üzereyken karşına çıkar.
          </p>
        </div>
      </div>
      {children}
    </main>
  );
}
