package app.kula.pendamping;

import android.content.Context;
import java.io.File;

/** Satu antrean per proses, di folder yang tidak ikut cadangan, dienkripsi dengan Keystore. */
public final class Antrean {
    private static AntreanBerkas contoh;

    private Antrean() {}

    public static synchronized AntreanBerkas dari(Context context) {
        if (contoh == null) {
            File dir = context.getApplicationContext().getNoBackupFilesDir();
            contoh = new AntreanBerkas(new File(dir, "antrean.bin"), new PengacakKeystore());
        }
        return contoh;
    }
}
