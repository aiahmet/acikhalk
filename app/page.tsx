import Link from "next/link";

export default function LandingPage() {
  return (
    <section className="space-y-10 py-10">
      <div className="glass-panel rounded-2xl p-8 sm:p-12">
        <p className="font-display text-sm uppercase tracking-[0.2em] text-accent">AçıkKaynak Kamusal Bilgi Asistanı</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight sm:text-5xl">
          Resmi kaynak yoksa cevap yok.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-foreground/80">
          AçıkHak, SGK, KOSGEB, e-Devlet ve Engelsiz İŞKUR içeriklerinden kaynak göstererek yanıt üretir. Kaynaklar
          yeterli değilse tahmin yürütmez.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/chat"
            className="rounded-xl bg-accent px-5 py-3 font-semibold text-accentForeground transition hover:brightness-105"
          >
            Sohbeti Başlat
          </Link>
          <Link
            href="/admin"
            className="rounded-xl border border-border bg-card px-5 py-3 font-semibold text-foreground transition hover:bg-muted"
          >
            Admin Paneli
          </Link>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          "Her cevapta atıf kartları",
          "Yetersiz kanıtta otomatik ret",
          "PII uyarısı ve isteğe bağlı redaksiyon"
        ].map((item) => (
          <article key={item} className="glass-panel rounded-xl p-5 text-sm font-medium">
            {item}
          </article>
        ))}
      </div>
    </section>
  );
}

