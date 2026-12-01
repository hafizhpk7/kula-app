package app.kula.pendamping;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** AES-256-GCM dengan kunci yang disimpan di Android Keystore (tidak bisa diekspor). Format: IV (12 byte) + sandi. */
public final class PengacakKeystore implements AntreanBerkas.Pengacak {
    private static final String ALIAS = "kula_antrean_v1";
    private static final String KEYSTORE = "AndroidKeyStore";
    private static final int PANJANG_IV = 12;

    private SecretKey kunci() throws GeneralSecurityException, IOException {
        KeyStore ks = KeyStore.getInstance(KEYSTORE);
        ks.load(null);
        if (ks.containsAlias(ALIAS)) {
            KeyStore.Entry e = ks.getEntry(ALIAS, null);
            if (e instanceof KeyStore.SecretKeyEntry) return ((KeyStore.SecretKeyEntry) e).getSecretKey();
        }
        KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE);
        gen.init(
            new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        );
        return gen.generateKey();
    }

    @Override
    public byte[] sandi(byte[] polos) throws IOException {
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, kunci());
            byte[] iv = c.getIV();
            byte[] hasil = c.doFinal(polos);
            byte[] keluar = new byte[iv.length + hasil.length];
            System.arraycopy(iv, 0, keluar, 0, iv.length);
            System.arraycopy(hasil, 0, keluar, iv.length, hasil.length);
            return keluar;
        } catch (GeneralSecurityException e) {
            throw new IOException("enkripsi gagal", e);
        }
    }

    @Override
    public byte[] buka(byte[] sandi) throws IOException {
        if (sandi.length <= PANJANG_IV) throw new IOException("berkas terlalu pendek");
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, kunci(), new GCMParameterSpec(128, sandi, 0, PANJANG_IV));
            return c.doFinal(sandi, PANJANG_IV, sandi.length - PANJANG_IV);
        } catch (GeneralSecurityException e) {
            throw new IOException("dekripsi gagal", e);
        }
    }
}
