// Altyazılar: bir videoda hangi dillerin mevcut olduğunu bulur ve kullanıcının
// yazdığı dil listesini ("tr,en") doğrular.
//
// YouTube'da iki tür altyazı var:
//   - subtitles:           videoyu yükleyenin eklediği altyazılar (en iyisi)
//   - automatic_captions:  YouTube'un konuşmadan ürettiği altyazı ("xx-orig") ve
//                          bunun yüzlerce dile otomatik çevirisi
// Otomatik çevirilerin hepsini göstermek listeyi boğar; sadece orijinal dil ile
// Türkçe ve İngilizce çeviriyi gösteriyoruz.

import { aktifDil, t } from './dil.js';

// Dil kodunu seçili arayüz dilinde okunur ada çevirir: "tr" -> "Türkçe" / "Turkish"
export function dilAdi(kod) {
  const temel = String(kod).replace(/-orig$/, '');
  try {
    const ad = new Intl.DisplayNames([aktifDil()], { type: 'language' }).of(temel);
    if (ad && ad !== temel) return ad.charAt(0).toLocaleUpperCase(aktifDil()) + ad.slice(1);
  } catch {}
  return kod;
}

// yt-dlp'nin video bilgisinden (-J) seçilebilir altyazı listesi çıkarır.
// Döner: [{ kod, ad, tur: 'elle' | 'otomatik' | 'ceviri' }]
export function altyaziSecenekleri(bilgi) {
  const elle = Object.keys(bilgi?.subtitles ?? {}).filter((k) => k !== 'live_chat');
  const otomatik = Object.keys(bilgi?.automatic_captions ?? {});
  const sonuc = elle.map((kod) => ({ kod, ad: dilAdi(kod), tur: 'elle' }));

  // Konuşmanın orijinal dilindeki otomatik altyazı.
  for (const kod of otomatik.filter((k) => k.endsWith('-orig'))) {
    const temel = kod.replace(/-orig$/, '');
    if (!elle.includes(temel)) sonuc.push({ kod, ad: dilAdi(kod), tur: 'otomatik' });
  }

  // Türkçe ve İngilizce otomatik çeviri (elle olanı ya da orijinali yoksa).
  for (const kod of ['tr', 'en']) {
    const zatenVar = sonuc.some((s) => s.kod === kod || s.kod === `${kod}-orig`);
    if (!zatenVar && otomatik.includes(kod)) sonuc.push({ kod, ad: dilAdi(kod), tur: 'ceviri' });
  }
  return sonuc;
}

// Seçenek için açıklama: "elle eklenmiş" / "otomatik" / "otomatik çeviri"
export function altyaziTuru(tur) {
  return t({ elle: 'altyaziElle', otomatik: 'altyaziOtomatik', ceviri: 'altyaziCeviri' }[tur]);
}

// "tr, en" -> ["tr", "en"]; geçersiz kod varsa açıklamalı hata.
export function altyaziDilleriCoz(metin) {
  if (!metin) return [];
  const diller = String(metin)
    .split(/[,\s]+/)
    .map((d) => d.trim())
    .filter(Boolean);
  for (const d of diller) {
    if (!/^([a-z]{2,3}([-_][\w]+)?|all|hepsi)$/i.test(d)) throw new Error(t('altyaziGecersiz', { d }));
  }
  return diller.map((d) => (d.toLowerCase() === 'hepsi' ? 'all' : d));
}
