import { useMemo } from "react";
import { useAuth } from "../../../context/AuthContext";
import { useFamily } from "../../../shell/family/context/FamilyContext";
import { CloudRepository } from "./CloudRepository";
import { FamilyCloudRepository } from "./FamilyCloudRepository";
import { LocalRepository } from "./LocalRepository";
import { FinanceRepository } from "./types";
import { FEATURES } from "../../../config/features";
import { db } from "../../../services/firebase";
import { tokoFotoPerangkat } from "../../bayi/public";
import { LayananStruk, layananStrukKeluarga, layananStrukPribadi, LayananStrukTamu } from "../struk/layanan";
import { NAMA_DB_STRUK } from "../struk/batas";

export function useFinanceRepository(): {
  repository: FinanceRepository;
  userId: string | null;
  /** Foto struk (L1). null bila flag fotoStruk mati. */
  layananStruk: LayananStruk | null;
} {
  const { user, isGuest } = useAuth();
  const userId = user?.uid || null;
  const { status, family } = useFamily();

  const repository = useMemo<FinanceRepository>(() => {
    if (isGuest || !userId) {
      return new LocalRepository();
    }
    if (status === "active" && family?.id) {
      return new FamilyCloudRepository(family.id, userId);
    }
    return new CloudRepository(userId);
  }, [isGuest, userId, status, family?.id]);

  const layananStruk = useMemo<LayananStruk | null>(() => {
    if (!FEATURES.fotoStruk) return null;
    const toko = tokoFotoPerangkat(NAMA_DB_STRUK);
    if (isGuest || !userId) return new LayananStrukTamu(toko);
    if (status === "active" && family?.id) return layananStrukKeluarga(db, userId, family.id, toko);
    return layananStrukPribadi(db, userId, toko);
  }, [isGuest, userId, status, family?.id]);

  return { repository, userId, layananStruk };
}
