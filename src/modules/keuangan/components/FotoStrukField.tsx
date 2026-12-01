import React, { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Image as IkonFoto, Trash2 } from "lucide-react";
import { BottomSheet } from "../../../components/common/BottomSheet";
import { GalatFoto, siapkanFoto, FotoSiap } from "../../bayi/public";
import { BATAS_STRUK, PESAN_STRUK } from "../struk/batas";
import type { LayananStruk } from "../struk/layanan";
import { useStrukPenuh, useStrukThumb } from "../struk/useFotoStruk";

const idFotoBaru = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `foto-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Perkecil di perangkat (EXIF dibuang). Melempar pesan siap tampil. */
export async function siapkanStruk(berkas: Blob): Promise<FotoSiap> {
  try {
    return await siapkanFoto(berkas, idFotoBaru(), BATAS_STRUK);
  } catch (e) {
    if (e instanceof GalatFoto) throw new Error(e.alasan === "terlaluBesar" ? PESAN_STRUK.terlaluBesar : PESAN_STRUK.tidakTerbaca);
    throw new Error(PESAN_STRUK.tidakTerbaca);
  }
}

interface Props {
  layanan: LayananStruk;
  /** Foto yang sudah tersimpan (id dokumen). */
  fotoId?: string;
  /** Foto baru yang dipilih tetapi belum disimpan (form transaksi). */
  baru?: FotoSiap | null;
  disabled?: boolean;
  /** Dipanggil dengan foto yang sudah diperkecil. */
  onPilih: (f: FotoSiap) => void | Promise<void>;
  onLepas: () => void | Promise<void>;
  /** id unik untuk label bila beberapa kolom ada di satu halaman */
  idAwal: string;
  /** Dipanggil saat pemampatan mulai atau selesai (induk menonaktifkan Simpan selama itu). */
  onSibuk?: (sibuk: boolean) => void;
}

/**
 * Foto struk (L1): ambil dari kamera atau galeri, diperkecil dan dibersihkan di perangkat, pratinjau, ganti atau lepas.
 * Foto tidak dibaca otomatis dan tidak punya URL publik.
 */
export const FotoStrukField: React.FC<Props> = ({ layanan, fotoId, baru, disabled, onPilih, onLepas, idAwal, onSibuk }) => {
  const input = useRef<HTMLInputElement>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [lihat, setLihat] = useState(false);

  const urlBaru = useMemo(() => (baru ? URL.createObjectURL(new Blob([baru.thumb as BlobPart], { type: baru.mime })) : null), [baru]);
  useEffect(() => () => (urlBaru ? URL.revokeObjectURL(urlBaru) : undefined), [urlBaru]);
  const thumb = useStrukThumb(layanan, baru ? undefined : fotoId);
  const penuh = useStrukPenuh(layanan, lihat && !baru ? fotoId : undefined);

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0];
    e.target.value = "";
    if (!berkas) return;
    setGalat("");
    setSibuk(true);
    onSibuk?.(true);
    try {
      await onPilih(await siapkanStruk(berkas));
    } catch (err) {
      setGalat(err instanceof Error ? err.message : PESAN_STRUK.tidakTerbaca);
    } finally {
      setSibuk(false);
      onSibuk?.(false);
    }
  };

  const ada = Boolean(baru || fotoId);
  const srcThumb = urlBaru ?? (thumb && typeof thumb === "object" ? thumb.url : null);

  return (
    <div className="space-y-2">
      <p className="text-[13px] font-medium text-text" id={`${idAwal}-label`}>
        Foto struk
      </p>
      {ada && (
        <div className="flex items-center gap-3">
          {srcThumb ? (
            <button
              type="button"
              onClick={() => !baru && setLihat(true)}
              disabled={Boolean(baru)}
              aria-label={baru ? "Foto struk baru" : "Lihat foto struk"}
              className="rounded-control border border-border overflow-hidden shrink-0 cursor-pointer disabled:cursor-default"
            >
              <img src={srcThumb} alt="Foto struk" className="w-16 h-16 object-cover" />
            </button>
          ) : (
            <span className="w-16 h-16 rounded-control border border-border bg-surface-sunken flex items-center justify-center text-[11px] text-text-2 shrink-0">
              {thumb === "tidakAda" ? "Tidak ada" : "Memuat"}
            </span>
          )}
          <p className="text-[12px] text-text-2 flex-1">{baru ? "Foto akan disimpan bersama transaksi." : "Foto tersimpan."}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <input ref={input} id={`${idAwal}-berkas`} type="file" accept="image/*" capture="environment" className="sr-only" onChange={pilih} aria-labelledby={`${idAwal}-label`} disabled={disabled || sibuk} />
        <button
          type="button"
          disabled={disabled || sibuk}
          onClick={() => input.current?.click()}
          className="px-4 min-h-[44px] rounded-full border border-border-strong bg-surface text-text text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-surface-sunken transition cursor-pointer disabled:opacity-50"
        >
          {ada ? <IkonFoto className="w-4 h-4" aria-hidden="true" /> : <Camera className="w-4 h-4" aria-hidden="true" />}
          <span>{sibuk ? "Memperkecil…" : ada ? "Ganti foto" : "Ambil atau pilih foto"}</span>
        </button>
        {ada && (
          <button
            type="button"
            disabled={disabled || sibuk}
            onClick={() => void onLepas()}
            className="px-4 min-h-[44px] rounded-full border border-border-strong bg-surface text-danger-text text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-surface-sunken transition cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Lepas foto</span>
          </button>
        )}
      </div>

      <p className="text-[12px] text-text-2">
        {PESAN_STRUK.privasi}
        {!layanan.tersinkron && ` ${PESAN_STRUK.tamu}`}
      </p>
      {galat && (
        <p role="alert" className="text-[13px] text-danger-text font-medium">
          {galat}
        </p>
      )}

      <BottomSheet isOpen={lihat} onClose={() => setLihat(false)} title="Foto struk">
        {penuh && typeof penuh === "object" ? (
          <img src={penuh.url} alt="Foto struk, ukuran penuh" className="w-full h-auto rounded-control border border-border" />
        ) : (
          <p className="text-[14px] text-text-2 py-6 text-center">{penuh === "tidakAda" ? "Foto tidak ditemukan." : "Memuat foto…"}</p>
        )}
      </BottomSheet>
    </div>
  );
};
