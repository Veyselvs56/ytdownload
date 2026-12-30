// Oynatma listesi: içeriğini çekme ve "hangi videolar?" seçimini çözme.

import { calistir, ortakArgumanlar } from './ytdlp.js';
import { t } from './dil.js';

// Liste gibi davranan linkler:
//   - list= parametresi olanlar (oynatma listesi ya da listedeki bir video)
//   - kanal linkleri: /@kanal, /channel/..., /c/..., /user/... (ve /videos, /shorts sekmeleri)
export function listeLinkiMi(url) {
  try {
    const u = new URL(url);
    if (u.searchParams.has('list')) return true;
    return /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)(\/(videos|shorts|streams|playlists))?\/?$/.test(u.pathname);
  } catch {
    return false;
  }
}

// Linkte hem v= hem list= varsa: listeden açılmış tek bir video.
export function videoVeListeMi(url) {
  try {
    const u = new URL(url);
    return u.searchParams.has('list') && (u.searchParams.has('v') || u.hostname === 'youtu.be');
  } catch {
    return false;
  }
}

// Saf liste linki mi (içinde belirli bir video yok)?
export function sadeceListeMi(url) {
  return listeLinkiMi(url) && !videoVeListeMi(url);
}

// Listenin bütün videolarını tek tek açmadan (flat) hızlıca çeker.
export async function listeBilgisi(url) {
  const cikti = await calistir([...ortakArgumanlar(), '--flat-playlist', '--yes-playlist', '-J', url]);
  const veri = JSON.parse(cikti);
  if (veri._type !== 'playlist') throw new Error(t('listeDegil'));
  // Kanal ana sayfası "Videolar / Shorts / Canlı" sekmelerini liste olarak döndürür;
  // bu durumda ilk sekmeyi (genelde Videolar) açıyoruz.
  if (veri.entries?.length && veri.entries.every((e) => e._type === 'playlist' || e.ie_key === 'YoutubeTab')) {
    return listeBilgisi(veri.entries[0].url);
  }
  const videolar = (veri.entries ?? []).map((v, i) => ({
    sira: i + 1,
    baslik: v.title ?? t('basliksiz'),
    sure: Number(v.duration) || 0,
    id: v.id,
  }));
  return {
    baslik: veri.title ?? t('oynatmaListesi'),
    kanal: veri.uploader ?? veri.channel ?? '',
    videolar,
    toplamSure: videolar.reduce((top, v) => top + v.sure, 0),
  };
}

// Kullanıcının yazdığı seçimi sıra numaralarına çevirir.
// Desteklenenler:
//   "hepsi" / "tümü" / "all" / ""   -> hepsi
//   "ilk 10" / "first 10"           -> 1..10
//   "son 10" / "last 10"            -> sondan 10 tane
//   "5-15"                          -> 5..15
//   "1,3,7-9"                       -> 1,3,7,8,9
// Geçersizse açıklamalı bir Error fırlatır.
export function secimiCoz(ifade, toplam) {
  // "İlk", "ILK", "ilk" hepsi kabul: Türkçe küçültmede I -> ı olduğu için ı'yı i'ye çeviriyoruz.
  const metin = String(ifade ?? '').trim().toLocaleLowerCase('tr').replace(/ı/g, 'i');
  if (!toplam) throw new Error(t('listedeVideoYok'));
  if (['', 'hepsi', 'tümü', 'tumu', 'all'].includes(metin)) return aralik(1, toplam);

  const ilkSon = metin.match(/^(ilk|son|first|last)\s*(\d+)$/);
  if (ilkSon) {
    const n = Math.min(Number(ilkSon[2]), toplam);
    if (n < 1) throw new Error(t('enAzBir'));
    return ['ilk', 'first'].includes(ilkSon[1]) ? aralik(1, n) : aralik(toplam - n + 1, toplam);
  }

  const secilen = new Set();
  for (const parca of metin.split(/[,\s]+/).filter(Boolean)) {
    const m = parca.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw new Error(t('secimAnlasilamadi', { parca }));
    let bas = Number(m[1]);
    let bit = m[2] ? Number(m[2]) : bas;
    if (bas > bit) [bas, bit] = [bit, bas];
    if (bas < 1 || bit > toplam) throw new Error(t('secimAralikDisi', { toplam, parca }));
    for (let i = bas; i <= bit; i++) secilen.add(i);
  }
  return [...secilen].sort((a, b) => a - b);
}

function aralik(bas, bit) {
  return Array.from({ length: bit - bas + 1 }, (_, i) => bas + i);
}

// [1,2,3,7,9,10] -> "1-3,7,9-10"  (yt-dlp'nin --playlist-items biçimi)
export function playlistItemsMetni(siralar) {
  const parcalar = [];
  let bas = null;
  let onceki = null;
  for (const n of siralar) {
    if (bas === null) {
      bas = onceki = n;
    } else if (n === onceki + 1) {
      onceki = n;
    } else {
      parcalar.push(bas === onceki ? `${bas}` : `${bas}-${onceki}`);
      bas = onceki = n;
    }
  }
  if (bas !== null) parcalar.push(bas === onceki ? `${bas}` : `${bas}-${onceki}`);
  return parcalar.join(',');
}
