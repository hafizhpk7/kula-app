-- Langganan push dan jadwal kirim. Tanpa isi pengingat, id pengingat, judul, nama, nominal, atau uid asli.
CREATE TABLE IF NOT EXISTS langganan (
  id TEXT PRIMARY KEY,            -- hash endpoint
  uid_hash TEXT NOT NULL,         -- HMAC(uid): membatasi jumlah perangkat dan hapus-semua; bukan uid
  endpoint TEXT NOT NULL,
  tz_menit INTEGER NOT NULL,      -- selisih waktu setempat dari UTC, menit
  tenang_mulai INTEGER NOT NULL,  -- menit sejak tengah malam setempat
  tenang_selesai INTEGER NOT NULL,
  dibuat INTEGER NOT NULL,        -- menit epoch UTC
  gagal INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_langganan_uid ON langganan(uid_hash);

CREATE TABLE IF NOT EXISTS jadwal (
  langganan_id TEXT NOT NULL REFERENCES langganan(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL,            -- imunisasi | kpsp | tagihan
  kirim_pada INTEGER NOT NULL,    -- menit epoch UTC
  PRIMARY KEY (langganan_id, jenis, kirim_pada)
);
CREATE INDEX IF NOT EXISTS idx_jadwal_kirim ON jadwal(kirim_pada);
