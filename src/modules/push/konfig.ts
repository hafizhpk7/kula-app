import { FEATURES } from "../../config/features";

/** Alamat Worker push dan kunci publik VAPID (keduanya bukan rahasia). Tanpa keduanya, fitur push tidak aktif. */
export const PUSH_WORKER_URL = (import.meta.env.VITE_PUSH_WORKER_URL as string | undefined)?.replace(/\/+$/, "") ?? "";
export const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) ?? "";

export const pushDiaktifkan = (): boolean => FEATURES.pushNotif && !!PUSH_WORKER_URL && !!VAPID_PUBLIC_KEY;
