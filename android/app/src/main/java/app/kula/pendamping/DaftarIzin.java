package app.kula.pendamping;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Daftar izin penyedia: nama paket aplikasi yang notifikasinya boleh dibaca, beserta label. KOSONG di awal.
 * Hanya nama paket dan label yang disimpan di sini; tidak ada isi notifikasi.
 */
public final class DaftarIzin {
    public static final int MAKS_PAKET = 30;
    public static final int MAKS_LABEL = 40;

    private static final Pattern POLA_PAKET = Pattern.compile("^[a-zA-Z][a-zA-Z0-9_]*(\\.[a-zA-Z][a-zA-Z0-9_]*)+$");
    private static final String BERKAS = "kula_daftar_izin";

    private final SharedPreferences prefs;

    public DaftarIzin(Context context) {
        this.prefs = context.getApplicationContext().getSharedPreferences(BERKAS, Context.MODE_PRIVATE);
    }

    public static boolean sahPaket(String paket) {
        return paket != null && paket.length() <= 200 && POLA_PAKET.matcher(paket).matches();
    }

    /** Label yang dirapikan (dipangkas, maksimal 40 karakter), atau null bila kosong. */
    public static String rapikanLabel(String label) {
        if (label == null) return null;
        String t = label.trim();
        if (t.isEmpty()) return null;
        return t.length() > MAKS_LABEL ? t.substring(0, MAKS_LABEL).trim() : t;
    }

    public Map<String, String> semua() {
        Map<String, String> hasil = new LinkedHashMap<>();
        for (Map.Entry<String, ?> e : prefs.getAll().entrySet()) {
            if (e.getValue() instanceof String) hasil.put(e.getKey(), (String) e.getValue());
        }
        return Collections.unmodifiableMap(hasil);
    }

    public boolean diizinkan(String paket) {
        return paket != null && prefs.contains(paket);
    }

    public String label(String paket) {
        return prefs.getString(paket, null);
    }

    /** Ganti seluruh daftar. Mengembalikan false (tanpa mengubah apa pun) bila ada paket atau label tidak sah atau terlalu banyak. */
    public boolean tetapkan(Map<String, String> baru) {
        if (baru.size() > MAKS_PAKET) return false;
        Map<String, String> bersih = new LinkedHashMap<>();
        for (Map.Entry<String, String> e : baru.entrySet()) {
            String label = rapikanLabel(e.getValue());
            if (!sahPaket(e.getKey()) || label == null) return false;
            bersih.put(e.getKey(), label);
        }
        SharedPreferences.Editor ed = prefs.edit().clear();
        for (Map.Entry<String, String> e : bersih.entrySet()) ed.putString(e.getKey(), e.getValue());
        ed.apply();
        return true;
    }

    public void kosongkan() {
        prefs.edit().clear().apply();
    }
}
