-- Kabar fitur baru (opsional, bawaan mati). Hanya penanda perangkat mau menerima kabar dan versi terakhir yang sudah dikirim.
-- Tanpa isi kabar, judul, nama, atau nominal. Terapkan setelah 0001: wrangler d1 migrations apply kula-push --remote
ALTER TABLE langganan ADD COLUMN kabar INTEGER NOT NULL DEFAULT 0;
ALTER TABLE langganan ADD COLUMN kabar_terakhir TEXT;

-- Satu baris: versi catatan rilis terbaru yang diumumkan pemilik lewat POST /kabar.
CREATE TABLE IF NOT EXISTS kabar_rilis (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  versi TEXT NOT NULL,
  dibuat INTEGER NOT NULL          -- menit epoch UTC
);
