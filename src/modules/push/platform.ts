/** Deteksi perangkat untuk layar ajakan iPhone. */
export function adalahIOS(nav: Navigator = navigator): boolean {
  const ua = nav.userAgent || "";
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  // iPadOS 13+ mengaku Mac tetapi punya layar sentuh
  return /Macintosh/.test(ua) && (nav.maxTouchPoints ?? 0) > 1;
}

export function terpasangSebagaiApp(): boolean {
  try {
    if (window.matchMedia?.("(display-mode: standalone)").matches) return true;
  } catch {
    // lanjut
  }
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function pushDidukung(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
