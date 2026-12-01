package app.kula.pendamping;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** Logika antrean (batas jumlah, umur, hapus saat diserahkan). Enkripsi sungguhan (Keystore) hanya bisa dites di perangkat. */
public class AntreanBerkasTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();

    /** Pengacak uji: membalik byte supaya "sandi" berbeda dari teks polos, tanpa Keystore. */
    private static final AntreanBerkas.Pengacak BALIK = new AntreanBerkas.Pengacak() {
        @Override public byte[] sandi(byte[] polos) { return balik(polos); }
        @Override public byte[] buka(byte[] sandi) { return balik(sandi); }
        private byte[] balik(byte[] x) {
            byte[] y = new byte[x.length];
            for (int i = 0; i < x.length; i++) y[i] = (byte) (x[x.length - 1 - i] ^ 0x5A);
            return y;
        }
    };

    private File berkas;
    private AntreanBerkas antrean;
    private static final long NOW = 1_800_000_000_000L;

    @Before
    public void siapkan() throws IOException {
        berkas = new File(tmp.newFolder(), "antrean.bin");
        antrean = new AntreanBerkas(berkas, BALIK);
    }

    private static AntreanBerkas.Butir butir(String paket, String isi, long waktu) {
        return new AntreanBerkas.Butir(paket, "Label", "Judul", isi, waktu);
    }

    @Test
    public void bacaTidakMenghapus_hapusIdMenghapusYangDisebut() throws IOException {
        antrean.tambah(butir("com.a.b", "Kamu bayar Rp50.000", NOW), NOW);
        antrean.tambah(butir("com.c.d", "Kamu menerima Rp10.000", NOW), NOW);
        List<AntreanBerkas.Butir> hasil = antrean.semua(NOW);
        assertEquals(2, hasil.size());
        assertEquals("Kamu bayar Rp50.000", hasil.get(0).isi);
        assertEquals("membaca tidak menghapus (gagal simpan tidak menghilangkan notifikasi)", 2, antrean.semua(NOW).size());
        Set<String> ids = new HashSet<>();
        ids.add(hasil.get(0).id);
        ids.add("id-tidak-ada");
        antrean.hapusId(ids);
        List<AntreanBerkas.Butir> sisa = antrean.semua(NOW);
        assertEquals(1, sisa.size());
        assertEquals("com.c.d", sisa.get(0).paket);
        Set<String> semua = new HashSet<>();
        semua.add(sisa.get(0).id);
        antrean.hapusId(semua);
        assertEquals(0, antrean.jumlah(NOW));
        assertFalse("berkas dihapus bila kosong", berkas.exists());
    }

    @Test
    public void berkasTidakMemuatTeksPolos() throws IOException {
        antrean.tambah(butir("com.a.b", "RAHASIA-123", NOW), NOW);
        String mentah = new String(Files.readAllBytes(berkas.toPath()), StandardCharsets.ISO_8859_1);
        assertFalse(mentah.contains("RAHASIA-123"));
    }

    @Test
    public void yangKedaluwarsaDibuang() throws IOException {
        antrean.tambah(butir("com.a.b", "lama", NOW - AntreanBerkas.UMUR_MAKS_MS - 1), NOW - AntreanBerkas.UMUR_MAKS_MS - 1);
        antrean.tambah(butir("com.a.b", "baru", NOW), NOW);
        List<AntreanBerkas.Butir> hasil = antrean.semua(NOW);
        assertEquals(1, hasil.size());
        assertEquals("baru", hasil.get(0).isi);
    }

    @Test
    public void batasJumlahMembuangYangTerlama() throws IOException {
        for (int i = 0; i < AntreanBerkas.MAKS_BUTIR + 5; i++) antrean.tambah(butir("com.a.b", "n" + i, NOW), NOW);
        List<AntreanBerkas.Butir> hasil = antrean.semua(NOW);
        assertEquals(AntreanBerkas.MAKS_BUTIR, hasil.size());
        assertEquals("n5", hasil.get(0).isi);
        assertEquals("n" + (AntreanBerkas.MAKS_BUTIR + 4), hasil.get(hasil.size() - 1).isi);
    }

    @Test
    public void hapusPaketHanyaMenghapusPaketItu() throws IOException {
        antrean.tambah(butir("com.a.b", "satu", NOW), NOW);
        antrean.tambah(butir("com.c.d", "dua", NOW), NOW);
        antrean.hapusPaket("com.a.b");
        List<AntreanBerkas.Butir> hasil = antrean.semua(NOW);
        assertEquals(1, hasil.size());
        assertEquals("com.c.d", hasil.get(0).paket);
    }

    @Test
    public void berkasRusakDibuangTanpaMenggagalkan() throws IOException {
        Files.write(berkas.toPath(), new byte[] {1, 2, 3, 4});
        assertEquals(0, antrean.jumlah(NOW));
        assertTrue(antrean.semua(NOW).isEmpty());
        antrean.tambah(butir("com.a.b", "ok", NOW), NOW);
        assertEquals(1, antrean.jumlah(NOW));
    }

    @Test
    public void kosongkanMenghapusBerkas() throws IOException {
        antrean.tambah(butir("com.a.b", "x", NOW), NOW);
        antrean.kosongkan();
        assertFalse(berkas.exists());
    }
}
