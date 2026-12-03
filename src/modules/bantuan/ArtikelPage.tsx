import React, { useEffect, useRef } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { AppShell } from "../../shell/components/AppShell";
import { WARNA } from "../../components/common/UbinFitur";
import { artikelTersedia, cariArtikel, type BenderaBantuan } from "./artikel";
import { Tebal, benderaBantuan } from "./bantuan";

const kartu = "bg-surface rounded-card border border-border shadow-[var(--shadow-card)]";

export const ArtikelIsi: React.FC<{ id: string; bendera: BenderaBantuan }> = ({ id, bendera }) => {
  const a = cariArtikel(bendera, id);
  const judulRef = useRef<HTMLHeadingElement>(null);

  // Pindahkan fokus ke judul saat panduan dibuka, supaya pembaca layar langsung membacanya.
  useEffect(() => {
    judulRef.current?.focus();
  }, [id]);

  if (!a) return <Navigate to="/bantuan" replace />;
  const Ikon = a.ikon;
  const terkait = a.terkait.map((t) => artikelTersedia(bendera).find((x) => x.id === t)).filter((x) => !!x);

  return (
    <article className="space-y-5 animate-fadeIn w-full max-w-[720px] mx-auto" aria-labelledby="artikel-judul">
      <div className="flex items-center gap-2 text-[13px] text-text-2">
        <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${WARNA[a.warna]}`}>
          <Ikon className="w-5 h-5" aria-hidden="true" />
        </span>
        <span>{a.jalur}</span>
      </div>
      <div className="space-y-2">
        <h1 id="artikel-judul" ref={judulRef} tabIndex={-1} className="font-display text-[26px] sm:text-[28px] leading-tight text-text outline-none">
          {a.judul}
        </h1>
        <p className="text-[15px] text-text-2 leading-relaxed">{a.ringkas}</p>
      </div>

      <section aria-labelledby="artikel-langkah" className="space-y-3">
        <h2 id="artikel-langkah" className="font-display text-[16px] text-text">
          Langkahnya
        </h2>
        <ol className="space-y-3">
          {a.langkah.map((l, i) => (
            <li key={i} className="flex items-start gap-3">
              <span aria-hidden="true" className="w-8 h-8 rounded-full bg-primary text-primary-fg text-[14px] font-bold flex items-center justify-center shrink-0 font-tabular">
                {i + 1}
              </span>
              <span className="pt-1 text-[15px] text-text leading-relaxed">
                <span className="sr-only">Langkah {i + 1}: </span>
                <Tebal teks={l} />
              </span>
            </li>
          ))}
        </ol>
      </section>

      {a.masalah.length > 0 && (
        <section aria-labelledby="artikel-masalah" className="rounded-card bg-surface-sunken border border-border p-4 space-y-3">
          <h2 id="artikel-masalah" className="font-display text-[16px] text-text">
            Kalau ada yang tidak sesuai
          </h2>
          <dl className="space-y-3">
            {a.masalah.map((m) => (
              <div key={m.judul}>
                <dt className="text-[14px] font-semibold text-text">{m.judul}</dt>
                <dd className="text-[14px] text-text-2 leading-relaxed">
                  <Tebal teks={m.isi} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {terkait.length > 0 && (
        <section aria-labelledby="artikel-terkait" className="space-y-2">
          <h2 id="artikel-terkait" className="font-display text-[16px] text-text">
            Panduan terkait
          </h2>
          <ul className={`${kartu} divide-y divide-border overflow-hidden`}>
            {terkait.map((t) => {
              const TI = t!.ikon;
              return (
                <li key={t!.id}>
                  <Link to={`/bantuan/${t!.id}`} className="flex items-center gap-3 px-4 py-3 min-h-[56px] hover:bg-surface-sunken transition">
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${WARNA[t!.warna]}`}>
                      <TI className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="flex-1 min-w-0 text-[15px] font-semibold text-text">{t!.judul}</span>
                    <ChevronRight className="w-5 h-5 text-text-2 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {a.buka && (
        <Link
          to={a.buka.to}
          className="w-full min-h-[48px] rounded-full bg-primary hover:bg-primary-hover text-primary-fg text-[15px] font-semibold inline-flex items-center justify-center transition"
        >
          {a.buka.label}
        </Link>
      )}
    </article>
  );
};

/** Rute /bantuan/:id. Panduan yang tidak ada, atau yang flag fiturnya mati, dialihkan ke daftar. */
export const ArtikelPage: React.FC = () => {
  const { id = "" } = useParams();
  return (
    <AppShell title="Bantuan" back={{ to: "/bantuan", label: "Bantuan" }}>
      <ArtikelIsi id={id} bendera={benderaBantuan} />
    </AppShell>
  );
};

export default ArtikelPage;
