import { auth } from "../../services/firebase";
import { bangunJadwal, sidikJadwal } from "./jadwal";
import { PUSH_WORKER_URL, VAPID_PUBLIC_KEY, pushDiaktifkan } from "./konfig";
import { bacaPengaturanPush, PengaturanPush, simpanPengaturanPush } from "./pengaturan";
import { pushDidukung } from "./platform";
import { bacaSemuaPengingat, hapusSemuaPengingat } from "./sumber";
import { tulisRingkasanLokal, hapusRingkasanLokal, tulisKabarLokal } from "./ringkasanLokal";
import { FEATURES } from "../../config/features";
import { VERSI_SEKARANG } from "../rilis/catatan";

const KUNCI_SINKRON = "kula-push-sinkron";
/** Sinkron paling cepat sekali per 6 jam bila jadwal tidak berubah. */
const JEDA_MS = 6 * 60 * 60 * 1000;

export type HasilAktifkan = "ok" | "ditolak" | "tidak-didukung" | "gagal";

const tz = () => -new Date().getTimezoneOffset();

function kunciServer(): Uint8Array<ArrayBuffer> {
  const b = VAPID_PUBLIC_KEY.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "=".repeat((4 - (b.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function panggil(metode: "POST" | "DELETE", isi: unknown): Promise<boolean> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) return false;
  const r = await fetch(`${PUSH_WORKER_URL}/daftar`, { method: metode, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(isi) });
  return r.ok;
}

async function langganan(buat: boolean): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.ready;
  const ada = await reg.pushManager.getSubscription();
  if (ada || !buat) return ada;
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kunciServer() });
}

/**
 * Kirim jadwal ke Worker bila berubah atau sudah lewat 6 jam. Hanya {jenis, waktu kirim}, zona waktu, dan jam tenang meninggalkan perangkat.
 * Galat (jaringan, kuota habis, 503) ditelan: app tetap jalan dan mencoba lagi pada pembukaan berikutnya.
 */
export async function sinkron(paksa = false, sekarang = new Date()): Promise<boolean> {
  try {
    if (!pushDiaktifkan() || !pushDidukung()) return false;
    const p = bacaPengaturanPush();
    if (!p.aktif || Notification.permission !== "granted") return false;
    const sub = await langganan(false);
    if (!sub) return false;
    const pengingat = bacaSemuaPengingat();
    // Ringkasan lokal untuk service worker (teks umum per jenis, disusun di perangkat); tidak pernah dikirim ke server
    await tulisRingkasanLokal(pengingat.filter((e) => p.jenis[e.jenis]));
    // Kabar fitur baru: opsional dan mati bawaan. Service worker menanyakan versi terbaru ke Worker; yang disimpan di sini hanya penanda.
    const kabar = FEATURES.kabarFitur && p.kabarFiturBaru;
    await tulisKabarLokal({ aktif: kabar, url: PUSH_WORKER_URL, dilihat: VERSI_SEKARANG });
    const jadwal = bangunJadwal({ pengingat, pengaturan: p, sekarang, tzMenit: tz() });
    const sidik = sidikJadwal(jadwal, { ...p, kabarFiturBaru: kabar }, tz(), VERSI_SEKARANG);
    const terakhir = JSON.parse(localStorage.getItem(KUNCI_SINKRON) ?? "null") as { sidik: string; waktu: number } | null;
    if (!paksa && terakhir && terakhir.sidik === sidik && sekarang.getTime() - terakhir.waktu < JEDA_MS) return true;
    const ok = await panggil("POST", { endpoint: sub.endpoint, tz: tz(), tenang: [p.tenangMulai, p.tenangSelesai], jadwal, ...(kabar ? { kabar: true, versiApp: VERSI_SEKARANG } : {}) });
    if (ok) localStorage.setItem(KUNCI_SINKRON, JSON.stringify({ sidik, waktu: sekarang.getTime() }));
    return ok;
  } catch {
    return false;
  }
}

/** Dipanggil dari ketukan pengguna: minta izin, berlangganan, lalu sinkron pertama. */
export async function aktifkan(awal?: Partial<PengaturanPush>): Promise<HasilAktifkan> {
  if (!pushDiaktifkan() || !pushDidukung()) return "tidak-didukung";
  try {
    const izin = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (izin !== "granted") return "ditolak";
    const sub = await langganan(true);
    if (!sub) return "gagal";
    simpanPengaturanPush({ ...bacaPengaturanPush(), ...awal, aktif: true });
    const ok = await sinkron(true);
    return ok ? "ok" : "gagal";
  } catch {
    return "gagal";
  }
}

/** Matikan di perangkat ini: hapus di server, berhenti berlangganan, kosongkan ringkasan lokal. Selalu mematikan lokal walau server tak terjangkau. */
export async function matikan(): Promise<void> {
  try {
    const sub = pushDidukung() ? await langganan(false) : null;
    if (sub) {
      await panggil("DELETE", { endpoint: sub.endpoint }).catch(() => false);
      await sub.unsubscribe().catch(() => false);
    }
  } catch {
    // lanjut mematikan lokal
  }
  simpanPengaturanPush({ ...bacaPengaturanPush(), aktif: false });
  try {
    localStorage.removeItem(KUNCI_SINKRON);
  } catch {
    // tidak ada
  }
  await hapusRingkasanLokal();
}

/** Sebelum keluar dari akun: perangkat tidak boleh terus menerima pengingat akun sebelumnya. */
export async function lepasSaatKeluar(): Promise<void> {
  if (!bacaPengaturanPush().aktif) return;
  await matikan();
  hapusSemuaPengingat();
}
