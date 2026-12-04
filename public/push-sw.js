/*
 * Handler push untuk service worker (PN2, docs/fitur/PUSH-OPSI.md). Dimuat lewat workbox importScripts hanya bila flag pushNotif menyala saat build.
 * Push datang TANPA isi. Teks disusun di sini dari ringkasan lokal ({jenis, tanggal}) di IndexedDB, dan SELALU menampilkan notifikasi
 * (Safari mencabut izin bila push tidak menampilkan apa pun), termasuk bila ringkasan kosong atau tidak terbaca.
 */
(function () {
  var NAMA_DB = "kula-push";
  var STORE = "ringkasan";
  var UMUM = "Ada pengingat dari Kula. Buka untuk melihat.";
  var KABAR = "Ada fitur baru di Kula. Ketuk untuk melihat apa yang berubah.";
  var KABAR_TAMBAHAN = " Ada juga fitur baru di Kula.";
  var TUJUAN_KABAR = "/#/pembaruan";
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
  function susunTeks(daftar, sekarang, kabarBaru) {
    var dasar = susunPengingat(daftar, sekarang);
    if (!kabarBaru) return dasar;
    return dasar === UMUM ? KABAR : dasar + KABAR_TAMBAHAN;
  }

  function susunPengingat(daftar, sekarang) {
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

  function bacaKunci(kunci) {
    return new Promise(function (ok) {
      try {
        var r = indexedDB.open(NAMA_DB, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
        r.onerror = function () { ok(null); };
        r.onsuccess = function () {
          try {
            var g = r.result.transaction(STORE, "readonly").objectStore(STORE).get(kunci);
            g.onsuccess = function () { r.result.close(); ok(g.result || null); };
            g.onerror = function () { ok(null); };
          } catch (e) { ok(null); }
        };
      } catch (e) { ok(null); }
    });
  }

  function tulisKunci(kunci, nilai) {
    return new Promise(function (ok) {
      try {
        var r = indexedDB.open(NAMA_DB, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
        r.onerror = function () { ok(); };
        r.onsuccess = function () {
          try {
            var t = r.result.transaction(STORE, "readwrite");
            t.objectStore(STORE).put(nilai, kunci);
            t.oncomplete = function () { r.result.close(); ok(); };
            t.onerror = function () { ok(); };
          } catch (e) { ok(); }
        };
      } catch (e) { ok(); }
    });
  }

  /** Nomor versi terbaru yang diumumkan Worker, atau null (tanpa jaringan, lambat, atau galat). Hanya dipanggil bila pengguna memilih kabar. */
  function tanyaVersiKabar(url) {
    if (typeof fetch !== "function" || typeof url !== "string" || !url) return Promise.resolve(null);
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl && typeof setTimeout === "function" ? setTimeout(function () { ctl.abort(); }, 4000) : null;
    return fetch(url + "/kabar", ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { return r && r.ok ? r.json() : null; })
      .then(function (j) { return j && typeof j.versi === "string" ? j.versi : null; })
      .catch(function () { return null; })
      .then(function (v) { if (timer) clearTimeout(timer); return v; });
  }

  /** Apakah ada versi baru yang belum dilihat perangkat ini. Selalu dijawab, tidak pernah melempar. */
  function cekKabar(info) {
    if (!info || typeof info !== "object" || info.aktif !== true) return Promise.resolve(null);
    return tanyaVersiKabar(info.url).then(function (v) {
      return v && v !== info.dilihat ? v : null;
    });
  }

  self.addEventListener("push", function (event) {
    // Selalu menampilkan sesuatu, apa pun yang terjadi
    event.waitUntil(
      Promise.all([bacaKunci("daftar"), bacaKunci("kabar")])
        .then(function (h) {
          return cekKabar(h[1]).then(function (versiBaru) {
            var teks = susunTeks(h[0], new Date(), !!versiBaru);
            // Versi ini tidak diumumkan lagi di perangkat ini
            var simpan = versiBaru ? tulisKunci("kabar", { aktif: true, url: h[1].url, dilihat: versiBaru }) : Promise.resolve();
            return simpan.then(function () { return { teks: teks, kabar: !!versiBaru }; });
          });
        })
        .catch(function () { return { teks: UMUM, kabar: false }; })
        .then(function (t) {
          return self.registration.showNotification("Kula", {
            body: t.teks,
            icon: "/pwa-192x192.png",
            badge: "/favicon-32x32.png",
            tag: t.kabar ? "kula-kabar" : "kula-pengingat",
            renotify: false,
            data: t.kabar ? { ke: TUJUAN_KABAR } : {}
          });
        })
    );
  });

  self.addEventListener("notificationclick", function (event) {
    event.notification.close();
    var ke = event.notification && event.notification.data && event.notification.data.ke;
    if (typeof ke === "string" && ke.charAt(0) === "/") {
      event.waitUntil(self.clients.openWindow(ke));
      return;
    }
    event.waitUntil(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (klien) {
        for (var i = 0; i < klien.length; i++) if ("focus" in klien[i]) return klien[i].focus();
        return self.clients.openWindow("/");
      })
    );
  });

  if (typeof module !== "undefined" && module.exports) module.exports = { susunTeks: susunTeks, UMUM: UMUM, KABAR: KABAR };
})();
