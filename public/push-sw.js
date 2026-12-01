/*
 * Handler push untuk service worker (PN2, docs/fitur/PUSH-OPSI.md). Dimuat lewat workbox importScripts hanya bila flag pushNotif menyala saat build.
 * Push datang TANPA isi. Teks disusun di sini dari ringkasan lokal ({jenis, tanggal}) di IndexedDB, dan SELALU menampilkan notifikasi
 * (Safari mencabut izin bila push tidak menampilkan apa pun), termasuk bila ringkasan kosong atau tidak terbaca.
 */
(function () {
  var NAMA_DB = "kula-push";
  var STORE = "ringkasan";
  var UMUM = "Ada pengingat dari Kula. Buka untuk melihat.";
  var TEKS = {
    imunisasi: { hariIni: "Ada jadwal imunisasi hari ini", besok: "Ada jadwal imunisasi besok", nanti: "Ada jadwal imunisasi yang akan datang" },
    kpsp: { hariIni: "Ada skrining KPSP hari ini", besok: "Ada skrining KPSP besok", nanti: "Ada skrining KPSP yang akan datang" },
    tagihan: { hariIni: "Ada tagihan yang jatuh tempo hari ini", besok: "Ada tagihan yang jatuh tempo besok", nanti: "Ada tagihan yang akan jatuh tempo" }
  };

  function ymd(d) {
    // Tanggal setempat perangkat
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  /** Susun teks umum dari ringkasan. Tanpa nama anak, nama tagihan, atau nominal. Dapat dites tanpa browser. */
  function susunTeks(daftar, sekarang) {
    if (!Array.isArray(daftar) || daftar.length === 0) return UMUM;
    var hariIni = ymd(sekarang);
    var besok = ymd(new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate() + 1));
    var potongan = [];
    ["imunisasi", "kpsp", "tagihan"].forEach(function (jenis) {
      var tanggal = daftar.filter(function (e) { return e && e.jenis === jenis && typeof e.tanggal === "string"; }).map(function (e) { return e.tanggal; });
      var dekat = tanggal.filter(function (t) { return t >= hariIni; }).sort()[0];
      if (!dekat) return;
      var kunci = dekat === hariIni ? "hariIni" : dekat === besok ? "besok" : "nanti";
      // Yang masih jauh tidak ikut: push datang H-7 dan H-1, jadi yang relevan hari ini atau besok, atau dalam seminggu
      var selisih = Math.round((new Date(dekat + "T00:00:00") - new Date(hariIni + "T00:00:00")) / 86400000);
      if (selisih > 7) return;
      potongan.push(TEKS[jenis][kunci]);
    });
    return potongan.length === 0 ? UMUM : potongan.slice(0, 2).join(". ") + ".";
  }

  function bacaRingkasan() {
    return new Promise(function (ok) {
      try {
        var r = indexedDB.open(NAMA_DB, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
        r.onerror = function () { ok(null); };
        r.onsuccess = function () {
          try {
            var g = r.result.transaction(STORE, "readonly").objectStore(STORE).get("daftar");
            g.onsuccess = function () { r.result.close(); ok(g.result || null); };
            g.onerror = function () { ok(null); };
          } catch (e) { ok(null); }
        };
      } catch (e) { ok(null); }
    });
  }

  self.addEventListener("push", function (event) {
    // Selalu menampilkan sesuatu, apa pun yang terjadi
    event.waitUntil(
      bacaRingkasan()
        .then(function (d) { return susunTeks(d, new Date()); })
        .catch(function () { return UMUM; })
        .then(function (teks) {
          return self.registration.showNotification("Kula", { body: teks, icon: "/pwa-192x192.png", badge: "/favicon-32x32.png", tag: "kula-pengingat", renotify: false });
        })
    );
  });

  self.addEventListener("notificationclick", function (event) {
    event.notification.close();
    event.waitUntil(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (klien) {
        for (var i = 0; i < klien.length; i++) if ("focus" in klien[i]) return klien[i].focus();
        return self.clients.openWindow("/");
      })
    );
  });

  if (typeof module !== "undefined" && module.exports) module.exports = { susunTeks: susunTeks, UMUM: UMUM };
})();
