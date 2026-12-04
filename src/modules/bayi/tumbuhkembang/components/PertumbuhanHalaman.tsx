import React from "react";
import { Profile } from "../../../../types";
import { PertumbuhanSection } from "./PertumbuhanSection";
import { SumberBatasan } from "./SumberBatasan";
import { Halaman } from "../../../../components/common/Halaman";

interface Props {
  profile: Profile;
  readOnly: boolean;
  onUpdateProfile: (p: Profile) => void;
  onBukaProfil: () => void;
  bukaUkur: boolean;
  onTutupUkur: () => void;
  sekarang?: Date;
}

/** Halaman Pertumbuhan (SKEMA-REVISI 2.6): grafik, catat ukuran, riwayat. Isinya `PertumbuhanSection` tanpa perubahan. */
export const PertumbuhanHalaman: React.FC<Props> = ({ profile, readOnly, onUpdateProfile, onBukaProfil, bukaUkur, onTutupUkur, sekarang }) => (
  <Halaman judul="Pertumbuhan" subjudul={profile.panggilan}>
    <PertumbuhanSection
      profile={profile}
      readOnly={readOnly}
      onUpdateProfile={onUpdateProfile}
      onBukaProfil={onBukaProfil}
      bukaUkur={bukaUkur}
      onTutupUkur={onTutupUkur}
      sekarang={sekarang}
    />
    <SumberBatasan />
  </Halaman>
);
