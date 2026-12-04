import type React from "react";
import {
  Baby,
  Car,
  Clapperboard,
  Coins,
  Gift,
  GraduationCap,
  HandHeart,
  HeartPulse,
  House,
  PartyPopper,
  Shapes,
  ShoppingBasket,
  Stethoscope,
  Store,
  Tag,
  UtensilsCrossed,
  Wallet,
  Zap
} from "lucide-react";
import type { WarnaUbin } from "../../../components/common/UbinFitur";

export interface GayaKategori {
  ikon: React.ElementType;
  warna: WarnaUbin;
}

/** Warna pekat berurutan untuk segmen bar dan penandanya; token aksen agar terbaca di mode terang dan gelap. */
export const WARNA_URUTAN = [
  "var(--primary)",
  "var(--accent)",
  "var(--info)",
  "var(--warning)",
  "var(--ubin-ungu-fg)"
];

const GAYA: Record<string, GayaKategori> = {
  "makan-minum": { ikon: UtensilsCrossed, warna: "coral" },
  "belanja-harian": { ikon: ShoppingBasket, warna: "hijau" },
  transportasi: { ikon: Car, warna: "langit" },
  "tagihan-utilitas": { ikon: Zap, warna: "kuning" },
  "rumah-cicilan": { ikon: House, warna: "toska" },
  kesehatan: { ikon: HeartPulse, warna: "coral" },
  "kesehatan-anak": { ikon: Stethoscope, warna: "toska" },
  "keperluan-anak": { ikon: Baby, warna: "ungu" },
  pendidikan: { ikon: GraduationCap, warna: "langit" },
  hiburan: { ikon: Clapperboard, warna: "ungu" },
  "sosial-donasi": { ikon: HandHeart, warna: "hijau" },
  "lainnya-keluar": { ikon: Shapes, warna: "kuning" },
  gaji: { ikon: Wallet, warna: "hijau" },
  usaha: { ikon: Store, warna: "toska" },
  "bonus-thr": { ikon: Gift, warna: "kuning" },
  hadiah: { ikon: PartyPopper, warna: "coral" },
  "lainnya-masuk": { ikon: Coins, warna: "kuning" }
};

const CADANGAN: WarnaUbin[] = ["langit", "ungu", "toska", "kuning", "coral", "hijau"];

/** Ikon + warna per kategori. Kategori buatan sendiri dapat warna tetap dari hash id-nya. */
export function gayaKategori(categoryId: string): GayaKategori {
  const dikenal = GAYA[categoryId];
  if (dikenal) return dikenal;
  let h = 0;
  for (let i = 0; i < categoryId.length; i++) h = (h * 31 + categoryId.charCodeAt(i)) >>> 0;
  return { ikon: Tag, warna: CADANGAN[h % CADANGAN.length] };
}
