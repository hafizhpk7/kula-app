import { FEATURES } from "../../config/features";
import { benderaBantuan } from "../bantuan/bantuan";
import { pushDiaktifkan } from "../push/konfig";
import type { BenderaRilis } from "./catatan";

export const benderaRilis: BenderaRilis = {
  ...benderaBantuan,
  bantuan: FEATURES.bantuan,
  tur: FEATURES.tur,
  kabarFitur: FEATURES.kabarFitur && pushDiaktifkan()
};
