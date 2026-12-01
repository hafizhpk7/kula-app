package app.kula.pendamping;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

/**
 * Menjalankan penyaring masuk terhadap fixture SINTETIS yang sama dengan tes TypeScript (docs/keuangan/contoh-notif/notif-sintetis.json,
 * dimuat lewat sourceSets.test.resources di app/build.gradle). Tes ini belum pernah dijalankan di komputer pengembang tanpa Android Studio;
 * jalankan dengan `./gradlew testDebugUnitTest`.
 */
public class SaringanMasukTest {
    private static JSONArray muatKasus() throws Exception {
        try (InputStream in = SaringanMasukTest.class.getClassLoader().getResourceAsStream("notif-sintetis.json")) {
            assertNotNull("fixture notif-sintetis.json tidak ditemukan di resources tes", in);
            byte[] data = in.readAllBytes();
            return new JSONObject(new String(data, StandardCharsets.UTF_8)).getJSONArray("kasus");
        }
    }

    @Test
    public void semuaKasusOtpDibuang() throws Exception {
        JSONArray kasus = muatKasus();
        int diperiksa = 0;
        for (int i = 0; i < kasus.length(); i++) {
            JSONObject k = kasus.getJSONObject(i);
            JSONObject h = k.getJSONObject("harapan");
            if (h.getString("tindakan").equals("abaikan") && "otp".equals(h.optString("alasan"))) {
                diperiksa++;
                assertEquals(k.getString("id"), SaringanMasuk.Hasil.DIBUANG_OTP, SaringanMasuk.periksa(true, false, false, k.getString("judul"), k.getString("isi")));
            }
        }
        assertTrue("fixture harus memuat kasus OTP", diperiksa >= 2);
    }

    @Test
    public void transaksiSungguhanTidakPernahDibuang() throws Exception {
        JSONArray kasus = muatKasus();
        int diperiksa = 0;
        for (int i = 0; i < kasus.length(); i++) {
            JSONObject k = kasus.getJSONObject(i);
            String tindakan = k.getJSONObject("harapan").getString("tindakan");
            if (tindakan.equals("catat") || tindakan.equals("tunggu") || tindakan.equals("duplikat")) {
                diperiksa++;
                assertEquals(k.getString("id"), SaringanMasuk.Hasil.LOLOS, SaringanMasuk.periksa(true, false, false, k.getString("judul"), k.getString("isi")));
            }
        }
        assertTrue("fixture harus memuat kasus transaksi", diperiksa >= 20);
    }

    @Test
    public void ajariKulaJugaLolos() throws Exception {
        try (InputStream in = SaringanMasukTest.class.getClassLoader().getResourceAsStream("notif-sintetis.json")) {
            JSONArray ajari = new JSONObject(new String(in.readAllBytes(), StandardCharsets.UTF_8)).getJSONArray("ajariKula");
            for (int i = 0; i < ajari.length(); i++) {
                JSONObject c = ajari.getJSONObject(i).getJSONObject("contohAjar");
                assertEquals(SaringanMasuk.Hasil.LOLOS, SaringanMasuk.periksa(true, false, false, c.getString("judul"), c.getString("isi")));
                JSONArray uji = ajari.getJSONObject(i).getJSONArray("contohUji");
                for (int j = 0; j < uji.length(); j++) {
                    JSONObject u = uji.getJSONObject(j);
                    assertEquals(SaringanMasuk.Hasil.LOLOS, SaringanMasuk.periksa(true, false, false, u.getString("judul"), u.getString("isi")));
                }
            }
        }
    }

    @Test
    public void paketTidakDiizinkanDiabaikanWalauIsinyaTransaksi() {
        assertEquals(SaringanMasuk.Hasil.DIABAIKAN, SaringanMasuk.periksa(false, false, false, "Pembayaran berhasil", "Kamu bayar Rp50.000 ke Toko Contoh."));
    }

    @Test
    public void ongoingRingkasanGrupDanKosongDiabaikan() {
        assertEquals(SaringanMasuk.Hasil.DIABAIKAN, SaringanMasuk.periksa(true, true, false, "Judul", "Rp50.000"));
        assertEquals(SaringanMasuk.Hasil.DIABAIKAN, SaringanMasuk.periksa(true, false, true, "Judul", "Rp50.000"));
        assertEquals(SaringanMasuk.Hasil.DIABAIKAN, SaringanMasuk.periksa(true, false, false, null, null));
        assertEquals(SaringanMasuk.Hasil.DIABAIKAN, SaringanMasuk.periksa(true, false, false, "  ", ""));
    }

    @Test
    public void otpTanpaMemandangHurufBesarKecil() {
        assertEquals(SaringanMasuk.Hasil.DIBUANG_OTP, SaringanMasuk.periksa(true, false, false, "KODE OTP", "482913"));
        assertEquals(SaringanMasuk.Hasil.DIBUANG_OTP, SaringanMasuk.periksa(true, false, false, "", "Jangan bagikan kode ini kepada siapa pun"));
        assertEquals(SaringanMasuk.Hasil.DIBUANG_OTP, SaringanMasuk.periksa(true, false, false, "Verifikasi", "Berlaku 5 menit"));
    }
}
