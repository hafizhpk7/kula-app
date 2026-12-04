import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, FileBarChart, Info, Plus, Trash2 } from "lucide-react";
import { Kartu } from "../../components/common/Kartu";
import { Tombol, TautanTombol, NadaTombol } from "../../components/common/Tombol";
import { Field, Isian, Pilihan, IsianPanjang } from "../../components/common/Field";
import { Halaman } from "../../components/common/Halaman";
import { BarProgres } from "../../components/common/BarProgres";
import { Banner } from "../../components/common/Banner";
import { GelembungIkon } from "../../components/common/GelembungIkon";
import { useTheme } from "../../context/ThemeContext";

/**
 * Katalog komponen design system. HANYA mode dev (lihat App.tsx): tidak dirender dan tidak dibundel di produksi.
 * Isinya teks contoh; tidak membaca data pengguna.
 */
const Bagian: React.FC<{ judul: string; children: React.ReactNode }> = ({ judul, children }) => (
  <section className="space-y-3">
    <h2 className="font-display text-20 text-text">{judul}</h2>
    {children}
  </section>
);

const NADA: { nada: NadaTombol; label: string }[] = [
  { nada: "primer", label: "Simpan" },
  { nada: "sekunder", label: "Batal" },
  { nada: "bahaya", label: "Hapus keluarga" }
];

export default function KatalogKomponen() {
  const { resolvedTheme, setTheme } = useTheme();
  const [sibuk, setSibuk] = useState(false);

  return (
    <div className="min-h-dvh bg-bg">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-26 text-text">Katalog komponen</h1>
            <p className="text-13 text-text-2">Hanya mode dev. Kontrak: docs/design-system/KOMPONEN.md</p>
          </div>
          <Tombol nada="sekunder" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
            {resolvedTheme === "dark" ? "Ganti ke terang" : "Ganti ke gelap"}
          </Tombol>
        </header>

        <Bagian judul="Kartu">
          <div className="grid gap-4 sm:grid-cols-2">
            <Kartu judul="biasa" jarakIsi="3">
              <p className="text-14 text-text-2">p-5, judul h2, jarakIsi 3.</p>
            </Kartu>
            <Kartu varian="rapat" judul="rapat" jarakIsi="2">
              <p className="text-14 text-text-2">p-4 untuk kartu kecil.</p>
            </Kartu>
            <Kartu varian="tanpaPadding" aria-label="tanpaPadding">
              <ul className="divide-y divide-border">
                {["Baris satu", "Baris dua", "Baris tiga"].map((b) => (
                  <li key={b} className="px-5 py-3 text-14 text-text min-h-[44px] flex items-center">
                    {b}
                  </li>
                ))}
              </ul>
            </Kartu>
            <Kartu varian="sorot" modul="uang" judul="sorot · uang" jarakIsi="2">
              <p className="font-display text-34 leading-none font-tabular text-text">Rp 1.250.000</p>
              <p className="text-13 text-text-2">Latar mod-uang-tint.</p>
            </Kartu>
            <Kartu varian="sorot" modul="bayi" judul="sorot · bayi">
              <p className="text-14 text-text-2">Latar mod-bayi-tint.</p>
            </Kartu>
            <Kartu judul="Dengan aksi judul" aksiJudul={<a href="#/dev/komponen" className="text-13 font-medium text-primary-text min-h-[44px] inline-flex items-center">Lihat semua</a>}>
              <p className="text-14 text-text-2">aksiJudul di kanan judul.</p>
            </Kartu>
          </div>
        </Bagian>

        <Bagian judul="Tombol">
          <Kartu jarakIsi="4" aria-label="Tombol">
            {(["biasa", "besar"] as const).map((ukuran) => (
              <div key={ukuran} className="space-y-2">
                <p className="text-12 font-medium text-text-2">ukuran {ukuran} ({ukuran === "biasa" ? "44px" : "48px"})</p>
                <div className="flex flex-wrap gap-2">
                  {NADA.map(({ nada, label }) => (
                    <Tombol key={nada} nada={nada as Exclude<NadaTombol, "modul">} ukuran={ukuran}>
                      {label}
                    </Tombol>
                  ))}
                  <Tombol nada="modul" modul="uang" ukuran={ukuran} ikon={Plus}>
                    Catat
                  </Tombol>
                  <Tombol nada="modul" modul="bayi" ukuran={ukuran}>
                    Tandai selesai
                  </Tombol>
                </div>
              </div>
            ))}
            <div className="space-y-2">
              <p className="text-12 font-medium text-text-2">nonaktif, sibuk, ikon, penuh</p>
              <div className="flex flex-wrap gap-2">
                <Tombol disabled>Simpan</Tombol>
                <Tombol nada="sekunder" disabled>
                  Batal
                </Tombol>
                <Tombol sibuk={sibuk} labelSibuk="Menyimpan…" onClick={() => { setSibuk(true); window.setTimeout(() => setSibuk(false), 1500); }}>
                  Simpan (coba sibuk)
                </Tombol>
                <Tombol nada="bahaya" ikon={Trash2}>
                  Hapus transaksi
                </Tombol>
                <TautanTombol to="/dev/komponen" nada="sekunder" ikon={FileBarChart}>
                  Laporan (tautan)
                </TautanTombol>
              </div>
              <Tombol ukuran="besar" penuh>
                Simpan perubahan
              </Tombol>
            </div>
          </Kartu>
        </Bagian>

        <Bagian judul="Field">
          <Kartu jarakIsi="4" aria-label="Field">
            <Field id="kat-nama" label="Nama dompet" bantuan="Mis. Kas Utama">
              <Isian placeholder="Kas Utama" />
            </Field>
            <Field id="kat-nominal" label="Nominal" galat="Nominal belum diisi.">
              <Isian inputMode="numeric" />
            </Field>
            <Field id="kat-cari" label="Cari transaksi" labelTersembunyi>
              <Isian type="search" latar="cekung" placeholder="Cari transaksi" />
            </Field>
            <Field id="kat-kategori" label="Kategori">
              <Pilihan defaultValue="makan">
                <option value="makan">Makan & Minum</option>
                <option value="transport">Transportasi</option>
              </Pilihan>
            </Field>
            <Field id="kat-catatan" label="Catatan (opsional)">
              <IsianPanjang rows={3} />
            </Field>
            <Field id="kat-mati" label="Nonaktif">
              <Isian disabled defaultValue="Tidak bisa diubah" />
            </Field>
          </Kartu>
        </Bagian>

        <Bagian judul="Halaman">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-card bg-bg border border-border p-3">
              <Halaman judul="Ringkasan dokter" subjudul="Data untuk kunjungan" induk={{ to: "/dev/komponen", label: "Tumbuh kembang" }}>
                <Kartu varian="rapat">
                  <p className="text-13 text-text-2">siap, dengan induk</p>
                </Kartu>
              </Halaman>
            </div>
            <div className="rounded-card bg-bg border border-border p-3">
              <Halaman judul="Tagihan" status="memuat" />
            </div>
            <div className="rounded-card bg-bg border border-border p-3">
              <Halaman judul="Tagihan" status="galat" galat={{ pesan: "Tagihan belum bisa dimuat.", ulangi: () => undefined }} />
            </div>
          </div>
        </Bagian>

        <Bagian judul="Banner">
          <div className="space-y-3 max-w-xl">
            <Banner nada="info" ikon={Info}>Berkas dibaca di perangkat ini, tidak diunggah.</Banner>
            <Banner nada="peringatan" ikon={AlertTriangle} aksi={<a href="#/dev/komponen" className="font-medium underline min-h-[44px] inline-flex items-center">Periksa</a>}>3 transaksi perlu dicek.</Banner>
            <Banner nada="bahaya" peran="alert" ikon={AlertTriangle}>Kode undangan tidak berlaku. Minta kode baru.</Banner>
            <Banner nada="primer" ikon={CheckCircle2} aksi={<a href="#/dev/komponen" className="font-medium underline min-h-[44px] inline-flex items-center">Pasang</a>}>Pasang Kula di layar utama agar cepat dibuka.</Banner>
          </div>
        </Bagian>

        <Bagian judul="BarProgres">
          <Kartu jarakIsi="4" aria-label="BarProgres">
            <div className="space-y-1"><p className="text-12 text-text-2">primer · 45% · md</p><BarProgres nilai={45} label="Contoh primer" /></div>
            <div className="space-y-1"><p className="text-12 text-text-2">peringatan · 93% · warning-bar</p><BarProgres nilai={93} nada="peringatan" label="Contoh peringatan" /></div>
            <div className="space-y-1"><p className="text-12 text-text-2">bahaya · 117% (dipotong 100%) · sm</p><BarProgres nilai={117} nada="bahaya" tinggi="sm" label="Contoh bahaya" /></div>
            <div className="space-y-1"><p className="text-12 text-text-2">tinggi lg · maks sendiri (250 dari 1000)</p><BarProgres nilai={250} maks={1000} tinggi="lg" label="Contoh lg" /></div>
          </Kartu>
        </Bagian>

        <Bagian judul="GelembungIkon">
          <Kartu jarakIsi="3" aria-label="GelembungIkon">
            <div className="flex items-center gap-3">
              {(["hijau", "coral", "langit", "kuning", "ungu", "toska"] as const).map((w) => (
                <GelembungIkon key={w} warna={w} ikon={Info} />
              ))}
              <GelembungIkon warna="hijau" ikon={Info} ukuran="9" />
            </div>
          </Kartu>
        </Bagian>

        <Bagian judul="Skala teks">
          <Kartu varian="tanpaPadding" aria-label="Skala teks">
            <ul className="divide-y divide-border">
              {(["text-12", "text-13", "text-14", "text-15", "text-16", "text-18", "text-20", "text-26", "text-34"] as const).map((k) => (
                <li key={k} className="px-5 py-3 flex items-baseline gap-4">
                  <code className="text-12 text-text-2 w-16 shrink-0">{k}</code>
                  <span className={`${k} text-text`}>Catat transaksi bulan ini</span>
                </li>
              ))}
            </ul>
          </Kartu>
        </Bagian>
      </div>
    </div>
  );
}
