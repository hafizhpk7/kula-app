package app.kula.pendamping;

import android.content.Context;
import android.content.Intent;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Jembatan Capacitor ke pendengar notifikasi (NA1). Antarmuka TypeScript: src/modules/keuangan/android/plugin.ts.
 * Yang dikembalikan ke JavaScript hanya butir dari paket yang diizinkan dan lolos saringan; isinya dihapus dari antrean saat diserahkan.
 */
@CapacitorPlugin(name = "NotifikasiKeuangan")
public class NotifikasiKeuanganPlugin extends Plugin {
    private static WeakReference<NotifikasiKeuanganPlugin> aktif = new WeakReference<>(null);

    @Override
    public void load() {
        aktif = new WeakReference<>(this);
    }

    /** Dipanggil pendengar saat ada butir baru. Hanya memberi tahu jumlah; tanpa isi. */
    static void beritahuAntreanBerubah() {
        NotifikasiKeuanganPlugin p = aktif.get();
        if (p == null) return;
        JSObject o = new JSObject();
        o.put("ada", true);
        p.notifyListeners("antreanBerubah", o);
    }

    private Context ctx() {
        return getContext().getApplicationContext();
    }

    @PluginMethod
    public void statusAkses(PluginCall call) {
        boolean diizinkan = NotificationManagerCompat.getEnabledListenerPackages(ctx()).contains(ctx().getPackageName());
        JSObject o = new JSObject();
        o.put("diizinkan", diizinkan);
        call.resolve(o);
    }

    @PluginMethod
    public void bukaPengaturanAkses(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Halaman pengaturan akses notifikasi tidak bisa dibuka.");
        }
    }

    @PluginMethod
    public void ambilDaftarIzin(PluginCall call) {
        JSArray arr = new JSArray();
        for (Map.Entry<String, String> e : new DaftarIzin(ctx()).semua().entrySet()) {
            JSObject o = new JSObject();
            o.put("paket", e.getKey());
            o.put("label", e.getValue());
            arr.put(o);
        }
        JSObject hasil = new JSObject();
        hasil.put("paket", arr);
        call.resolve(hasil);
    }

    /** Ganti seluruh daftar izin. Antrean milik paket yang dilepas ikut dihapus. */
    @PluginMethod
    public void setDaftarIzin(PluginCall call) {
        JSArray masuk = call.getArray("paket");
        if (masuk == null) {
            call.reject("paket wajib diisi");
            return;
        }
        Map<String, String> baru = new LinkedHashMap<>();
        try {
            for (int i = 0; i < masuk.length(); i++) {
                JSONObject o = masuk.getJSONObject(i);
                baru.put(o.getString("paket"), o.getString("label"));
            }
        } catch (JSONException e) {
            call.reject("bentuk daftar tidak sah");
            return;
        }
        DaftarIzin daftar = new DaftarIzin(ctx());
        Map<String, String> lama = daftar.semua();
        if (!daftar.tetapkan(baru)) {
            call.reject("Daftar tidak sah: nama paket atau label salah, atau lebih dari " + DaftarIzin.MAKS_PAKET + " paket.");
            return;
        }
        try {
            for (String paket : lama.keySet()) if (!baru.containsKey(paket)) Antrean.dari(ctx()).hapusPaket(paket);
        } catch (Exception e) {
            // Antrean tidak bisa dibersihkan: daftar tetap berlaku
        }
        call.resolve();
    }

    /** Serahkan semua butir ke JavaScript. TIDAK menghapusnya: JavaScript memanggil hapusButir setelah hasilnya tersimpan. */
    @PluginMethod
    public void ambilAntrean(PluginCall call) {
        try {
            List<AntreanBerkas.Butir> daftar = Antrean.dari(ctx()).semua(System.currentTimeMillis());
            JSArray arr = new JSArray();
            for (AntreanBerkas.Butir b : daftar) {
                JSObject o = new JSObject();
                o.put("id", b.id);
                o.put("paket", b.paket);
                o.put("label", b.label);
                o.put("judul", b.judul);
                o.put("isi", b.isi);
                o.put("waktu", b.waktu);
                arr.put(o);
            }
            JSObject hasil = new JSObject();
            hasil.put("butir", arr);
            call.resolve(hasil);
        } catch (Exception e) {
            call.reject("Antrean tidak bisa dibaca.");
        }
    }

    /** Hapus butir yang sudah selesai diproses (hasilnya tersimpan, atau memang dibuang oleh pengurai). */
    @PluginMethod
    public void hapusButir(PluginCall call) {
        JSArray ids = call.getArray("id");
        if (ids == null) {
            call.reject("id wajib diisi");
            return;
        }
        try {
            Set<String> set = new HashSet<>();
            for (int i = 0; i < ids.length(); i++) set.add(ids.getString(i));
            Antrean.dari(ctx()).hapusId(set);
            call.resolve();
        } catch (Exception e) {
            call.reject("Butir tidak bisa dihapus.");
        }
    }

    @PluginMethod
    public void jumlahAntrean(PluginCall call) {
        try {
            JSObject o = new JSObject();
            o.put("jumlah", Antrean.dari(ctx()).jumlah(System.currentTimeMillis()));
            call.resolve(o);
        } catch (Exception e) {
            call.reject("Antrean tidak bisa dibaca.");
        }
    }

    /** Matikan: hapus antrean dan kosongkan daftar izin. Akses notifikasi di pengaturan sistem tetap dimatikan pengguna sendiri. */
    @PluginMethod
    public void matikan(PluginCall call) {
        new DaftarIzin(ctx()).kosongkan();
        Antrean.dari(ctx()).kosongkan();
        call.resolve();
    }
}
