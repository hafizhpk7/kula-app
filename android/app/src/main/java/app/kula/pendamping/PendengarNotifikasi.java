package app.kula.pendamping;

import android.app.Notification;
import android.content.ComponentName;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Pembaca notifikasi (NA1). Urutan di onNotificationPosted:
 *  1. paket tidak ada di daftar izin  -> berhenti SEBELUM isi notifikasi disentuh;
 *  2. ongoing, ringkasan grup, kosong, atau pesan OTP -> dibuang (SaringanMasuk), tanpa disimpan;
 *  3. sisanya masuk antrean terenkripsi untuk diurai JavaScript.
 * Isi notifikasi tidak pernah masuk log. Pekerjaan I/O dipindah ke thread latar (callback jalan di main thread).
 */
public class PendengarNotifikasi extends NotificationListenerService {
    private final ExecutorService latar = Executors.newSingleThreadExecutor();
    private DaftarIzin daftarIzin;

    @Override
    public void onCreate() {
        super.onCreate();
        daftarIzin = new DaftarIzin(this);
    }

    @Override
    public void onDestroy() {
        latar.shutdown();
        super.onDestroy();
    }

    @Override
    public void onListenerDisconnected() {
        // Sistem memutus pendengar (mis. penghemat baterai): minta tersambung lagi
        try {
            requestRebind(new ComponentName(this, PendengarNotifikasi.class));
        } catch (RuntimeException ignored) {
            // Tidak ada yang bisa dilakukan; pengguna masih bisa membuka ulang app
        }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        final String paket = sbn.getPackageName();
        if (!daftarIzin.diizinkan(paket)) return; // jangan menyentuh isinya

        final Notification n = sbn.getNotification();
        if (n == null) return;
        final boolean ongoing = (n.flags & Notification.FLAG_ONGOING_EVENT) != 0;
        final boolean grup = (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0;
        final Bundle ekstra = n.extras;
        final String judul = teks(ekstra == null ? null : ekstra.getCharSequence(Notification.EXTRA_TITLE));
        String isi = teks(ekstra == null ? null : ekstra.getCharSequence(Notification.EXTRA_BIG_TEXT));
        if (isi.isEmpty()) isi = teks(ekstra == null ? null : ekstra.getCharSequence(Notification.EXTRA_TEXT));
        final String isiAkhir = isi;
        final long waktu = sbn.getPostTime();
        final String label = daftarIzin.label(paket);

        if (SaringanMasuk.periksa(true, ongoing, grup, judul, isiAkhir) != SaringanMasuk.Hasil.LOLOS) return;

        latar.execute(() -> {
            try {
                Antrean.dari(this).tambah(new AntreanBerkas.Butir(paket, label == null ? paket : label, judul, isiAkhir, waktu), System.currentTimeMillis());
                NotifikasiKeuanganPlugin.beritahuAntreanBerubah();
            } catch (Exception ignored) {
                // Gagal menulis antrean: notifikasi ini terlewat (tanpa mencatat isinya)
            }
        });
    }

    private static String teks(CharSequence cs) {
        return cs == null ? "" : cs.toString();
    }
}
