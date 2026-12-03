import { FEATURES } from "../../config/features";
import { benderaBantuan } from "../bantuan/bantuan";
import type { BenderaRilis } from "./catatan";

export const benderaRilis: BenderaRilis = { ...benderaBantuan, bantuan: FEATURES.bantuan };
