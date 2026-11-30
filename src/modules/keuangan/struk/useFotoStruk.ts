import { useCallback, useEffect, useState } from "react";
import type { RekamanFoto } from "../../bayi/public";
import type { LayananStruk } from "./layanan";

export type StatusStruk = { url: string } | "memuat" | "tidakAda";

/** URL objek per id (foto tidak pernah berubah). Dicabut saat id dilupakan (transaksi atau foto dihapus). */
const cacheThumb = new Map<string, string>();
const cacheFoto = new Map<string, string>();

const kunci = (r: RekamanFoto) => URL.createObjectURL(new Blob([r.data as BlobPart], { type: r.mime }));

export function lupakanStruk(id: string): void {
  for (const c of [cacheThumb, cacheFoto]) {
    const u = c.get(id);
    if (u) {
      URL.revokeObjectURL(u);
      c.delete(id);
    }
  }
}

function useBerkas(ambil: (() => Promise<RekamanFoto | undefined>) | null, cache: Map<string, string>, id: string | undefined): StatusStruk | null {
  const [status, setStatus] = useState<StatusStruk | null>(() => (id && cache.has(id) ? { url: cache.get(id)! } : id ? "memuat" : null));
  useEffect(() => {
    if (!id || !ambil) {
      setStatus(null);
      return;
    }
    if (cache.has(id)) {
      setStatus({ url: cache.get(id)! });
      return;
    }
    let batal = false;
    setStatus("memuat");
    ambil()
      .then((r) => {
        if (batal) return;
        if (!r) return setStatus("tidakAda");
        const url = kunci(r);
        cache.set(id, url);
        setStatus({ url });
      })
      .catch(() => !batal && setStatus("tidakAda"));
    return () => {
      batal = true;
    };
  }, [id, ambil, cache]);
  return status;
}

/** Thumbnail satu foto struk. null bila tidak ada id. */
export function useStrukThumb(layanan: LayananStruk | null, id: string | undefined): StatusStruk | null {
  const ambil = useCallback(async () => (layanan && id ? (await layanan.thumb([id])).get(id) : undefined), [layanan, id]);
  return useBerkas(layanan && id ? ambil : null, cacheThumb, id);
}

/** Foto penuh, dimuat saat dibuka. */
export function useStrukPenuh(layanan: LayananStruk | null, id: string | undefined): StatusStruk | null {
  const ambil = useCallback(async () => (layanan && id ? layanan.foto(id) : undefined), [layanan, id]);
  return useBerkas(layanan && id ? ambil : null, cacheFoto, id);
}
