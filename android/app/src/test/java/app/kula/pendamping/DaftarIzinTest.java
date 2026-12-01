package app.kula.pendamping;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class DaftarIzinTest {
    @Test
    public void namaPaketSah() {
        for (String ok : new String[] {"com.contoh.aplikasi", "id.contoh.app_1", "a.b"}) assertTrue(ok, DaftarIzin.sahPaket(ok));
    }

    @Test
    public void namaPaketTidakSah() {
        for (String salah : new String[] {"", "tanpa-titik", "com..contoh", ".com.contoh", "com.contoh.", "1com.contoh", "com.con toh", "com.contoh/../x", null}) {
            assertFalse(String.valueOf(salah), DaftarIzin.sahPaket(salah));
        }
        StringBuilder panjang = new StringBuilder("com.");
        for (int i = 0; i < 250; i++) panjang.append('a');
        assertFalse(DaftarIzin.sahPaket(panjang.toString()));
    }

    @Test
    public void labelDirapikan() {
        assertEquals("Contoh", DaftarIzin.rapikanLabel("  Contoh  "));
        assertNull(DaftarIzin.rapikanLabel("   "));
        assertNull(DaftarIzin.rapikanLabel(null));
        assertEquals(DaftarIzin.MAKS_LABEL, DaftarIzin.rapikanLabel("x".repeat(100)).length());
    }
}
