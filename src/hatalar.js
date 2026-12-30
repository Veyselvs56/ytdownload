// yt-dlp'nin uzun İngilizce hata mesajlarını kısa, anlaşılır mesajlara çevirir
// (seçili dile göre Türkçe ya da İngilizce).

import { t } from './dil.js';

const BILINENLER = [
  [/Sign in to confirm you.re not a bot/i, 'hBot'],
  [/confirm your age|age.restricted|inappropriate for some users/i, 'hYas'],
  [/Private video/i, 'hGizli'],
  [/members.only|Join this channel/i, 'hUye'],
  [/playlist does not exist/i, 'hListeYok'],
  [/Video unavailable|This video is unavailable|has been removed/i, 'hVideoYok'],
  [/not available in your country|blocked it in your country/i, 'hUlke'],
  [/Premieres in|live event will begin/i, 'hYayinlanmadi'],
  [/is not a valid URL|Unsupported URL/i, 'hLink'],
  [/could not (copy|find).*cookie|Could not copy Chrome cookie database/i, 'hCerez'],
  [/HTTP Error 403/i, 'h403'],
  [/Unable to download|Connection|timed out|getaddrinfo/i, 'hBaglanti'],
];

// "ERROR: [youtube] abc123: Bir şey oldu. Use --cookies ..." -> kısa metin
export function sadelestir(satir) {
  const ham = String(satir).replace(/^ERROR:\s*/, '');
  const id = ham.match(/^\[[^\]]+\]\s*([\w-]{6,}):/)?.[1];
  for (const [desen, anahtar] of BILINENLER) {
    if (desen.test(ham)) return id ? `${t(anahtar)} (${id})` : t(anahtar);
  }
  // Bilinmeyen hata: ön eki at, ilk cümleyi göster.
  const temiz = ham.replace(/^\[[^\]]+\]\s*/, '');
  return temiz.split(/\.\s+(?=[A-Z])/)[0];
}

// Birden çok hatayı tekrarsız birleştirir. Aynı sebep birden çok videoda
// olduysa (sadece sondaki video kimliği farklıysa) bir kez yazılır.
export function hatalariBirlestir(satirlar) {
  const mesajlar = satirlar.map(sadelestir);
  const sebepler = [...new Set(mesajlar.map((m) => m.replace(/ \([\w-]{6,}\)$/, '')))];
  if (sebepler.length === 1 && mesajlar.length > 1) {
    return `${sebepler[0]} (${t('videoSayisi', { n: mesajlar.length })})`;
  }
  return [...new Set(mesajlar)].join('\n');
}
