package app.kula.pendamping;

import java.util.regex.Pattern;

/**
 * Penyaring masuk (NA1, docs/keuangan/ANDROID-PENDAMPING.md bagian 3). Murni Java, tanpa Android, supaya bisa dites di JVM.
 *
 * Sengaja LEBIH LONGGAR daripada pengurai TypeScript di src/modules/keuangan/tangkap/: yang dibuang di sini hanya
 *  - notifikasi dari paket di luar daftar izin (isinya bahkan tidak dibaca, lihat PendengarNotifikasi),
 *  - notifikasi "ongoing" atau ringkasan grup, dan yang kosong,
 *  - pesan yang pasti kode verifikasi (OTP).
 * Penyaring ini TIDAK BOLEH membuang transaksi sungguhan; tes memeriksa seluruh notif-sintetis.json. Penguraian (nominal, arah,
 * merchant, promo, saldo, gagal, pengingat) dilakukan JavaScript.
 */
public final class SaringanMasuk {
    public enum Hasil {
        /** Paket tidak diizinkan, ongoing, ringkasan grup, atau kosong. */
        DIABAIKAN,
        /** Pesan kode verifikasi: dibuang tanpa menyimpan teks atau kodenya. */
        DIBUANG_OTP,
        /** Boleh masuk antrean untuk diurai JavaScript. */
        LOLOS
    }

    /** Sama dengan POLA_OTP di src/modules/keuangan/tangkap/kamus.ts. */
    private static final Pattern POLA_OTP = Pattern.compile(
        "\\botp\\b|kode verifikasi|verification code|adalah kode|kode (?:\\w+ )?kamu|jangan (?:bagikan|berikan|beritahu)|berlaku \\d+ menit",
        Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private SaringanMasuk() {}

    public static Hasil periksa(boolean paketDiizinkan, boolean ongoing, boolean ringkasanGrup, String judul, String isi) {
        if (!paketDiizinkan || ongoing || ringkasanGrup) return Hasil.DIABAIKAN;
        String j = judul == null ? "" : judul;
        String i = isi == null ? "" : isi;
        if (j.trim().isEmpty() && i.trim().isEmpty()) return Hasil.DIABAIKAN;
        if (POLA_OTP.matcher(j + ". " + i).find()) return Hasil.DIBUANG_OTP;
        return Hasil.LOLOS;
    }
}
