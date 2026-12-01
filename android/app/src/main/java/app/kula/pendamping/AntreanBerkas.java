package app.kula.pendamping;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Antrean notifikasi yang lolos penyaring, menunggu diurai JavaScript. Seluruh berkas dienkripsi lewat {@link Pengacak}
 * (di perangkat: AES-GCM dengan kunci di Android Keystore). Teks hidup paling lama 24 jam dan paling banyak 200 butir
 * (yang terlama dibuang). Butir TIDAK dihapus saat dibaca: JavaScript menghapusnya per id (hapusId) setelah hasil uraiannya
 * berhasil disimpan, supaya gagal simpan (offline, galat server) tidak menghilangkan notifikasi.
 */
public final class AntreanBerkas {
    public static final int MAKS_BUTIR = 200;
    public static final long UMUR_MAKS_MS = 24L * 60 * 60 * 1000;

    /** Enkripsi berkas. Di tes: implementasi identitas. */
    public interface Pengacak {
        byte[] sandi(byte[] polos) throws IOException;
        byte[] buka(byte[] sandi) throws IOException;
    }

    public static final class Butir {
        public final String id;
        public final String paket;
        public final String label;
        public final String judul;
        public final String isi;
        /** Waktu notifikasi dikirim, milidetik epoch. */
        public final long waktu;

        public Butir(String paket, String label, String judul, String isi, long waktu) {
            this(UUID.randomUUID().toString(), paket, label, judul, isi, waktu);
        }

        public Butir(String id, String paket, String label, String judul, String isi, long waktu) {
            this.id = id;
            this.paket = paket;
            this.label = label;
            this.judul = judul;
            this.isi = isi;
            this.waktu = waktu;
        }
    }

    private final File berkas;
    private final Pengacak pengacak;

    public AntreanBerkas(File berkas, Pengacak pengacak) {
        this.berkas = berkas;
        this.pengacak = pengacak;
    }

    public synchronized void tambah(Butir b, long sekarangMs) throws IOException {
        List<Butir> daftar = bacaSegar(sekarangMs);
        daftar.add(b);
        while (daftar.size() > MAKS_BUTIR) daftar.remove(0);
        tulis(daftar);
    }

    /** Semua butir yang belum kedaluwarsa (yang kedaluwarsa dibuang dari berkas). Tidak menghapus yang dikembalikan. */
    public synchronized List<Butir> semua(long sekarangMs) throws IOException {
        List<Butir> segar = bacaSegar(sekarangMs);
        if (segar.size() != baca().size()) {
            if (segar.isEmpty()) hapusBerkas();
            else tulis(segar);
        }
        return segar;
    }

    /** Hapus butir menurut id (setelah JavaScript selesai memprosesnya). Id yang tidak ada diabaikan. */
    public synchronized void hapusId(Set<String> ids) throws IOException {
        List<Butir> sisa = new ArrayList<>();
        for (Butir b : baca()) if (!ids.contains(b.id)) sisa.add(b);
        if (sisa.isEmpty()) hapusBerkas();
        else tulis(sisa);
    }

    public synchronized void hapusPaket(String paket) throws IOException {
        List<Butir> daftar = baca();
        List<Butir> sisa = new ArrayList<>();
        for (Butir b : daftar) if (!b.paket.equals(paket)) sisa.add(b);
        if (sisa.isEmpty()) hapusBerkas();
        else tulis(sisa);
    }

    public synchronized void kosongkan() {
        hapusBerkas();
    }

    public synchronized int jumlah(long sekarangMs) throws IOException {
        return bacaSegar(sekarangMs).size();
    }

    private List<Butir> bacaSegar(long sekarangMs) throws IOException {
        List<Butir> segar = new ArrayList<>();
        for (Butir b : baca()) if (sekarangMs - b.waktu <= UMUR_MAKS_MS) segar.add(b);
        return segar;
    }

    private List<Butir> baca() throws IOException {
        List<Butir> daftar = new ArrayList<>();
        if (!berkas.exists()) return daftar;
        byte[] sandi;
        try (FileInputStream in = new FileInputStream(berkas); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            sandi = out.toByteArray();
        }
        try {
            JSONArray arr = new JSONArray(new String(pengacak.buka(sandi), StandardCharsets.UTF_8));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                daftar.add(new Butir(o.getString("id"), o.getString("paket"), o.getString("label"), o.optString("judul", ""), o.optString("isi", ""), o.getLong("waktu")));
            }
        } catch (JSONException | IOException e) {
            // Berkas rusak atau kunci berubah: antrean dibuang, bukan menggagalkan layanan
            hapusBerkas();
            return new ArrayList<>();
        }
        return daftar;
    }

    private void tulis(List<Butir> daftar) throws IOException {
        JSONArray arr = new JSONArray();
        try {
            for (Butir b : daftar) {
                JSONObject o = new JSONObject();
                o.put("id", b.id);
                o.put("paket", b.paket);
                o.put("label", b.label);
                o.put("judul", b.judul);
                o.put("isi", b.isi);
                o.put("waktu", b.waktu);
                arr.put(o);
            }
        } catch (JSONException e) {
            throw new IOException(e);
        }
        byte[] sandi = pengacak.sandi(arr.toString().getBytes(StandardCharsets.UTF_8));
        File tmp = new File(berkas.getParentFile(), berkas.getName() + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(sandi);
            out.getFD().sync();
        }
        if (!tmp.renameTo(berkas)) {
            hapusBerkas();
            if (!tmp.renameTo(berkas)) throw new IOException("antrean tidak bisa ditulis");
        }
    }

    private void hapusBerkas() {
        //noinspection ResultOfMethodCallIgnored
        berkas.delete();
    }
}
