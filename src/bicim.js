// Sayıları ve süreleri insanın okuyacağı hâle getiren küçük yardımcılar.

import { aktifDil, t } from './dil.js';

// 1536000 -> "1.5 MB"
export function boyut(bayt) {
  if (!bayt || !Number.isFinite(bayt)) return '?';
  const birimler = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (bayt >= 1024 && i < birimler.length - 1) {
    bayt /= 1024;
    i++;
  }
  return `${bayt.toFixed(i === 0 ? 0 : 1)} ${birimler[i]}`;
}

// İlerleme çubuğu için kalan süre: 75 -> "01:15"
export function kalanSure(saniye) {
  if (!saniye || !Number.isFinite(saniye)) return '--:--';
  const sa = Math.floor(saniye / 3600);
  const d = Math.floor((saniye % 3600) / 60);
  const s = Math.floor(saniye % 60);
  const iki = (n) => String(n).padStart(2, '0');
  return sa ? `${sa}:${iki(d)}:${iki(s)}` : `${iki(d)}:${iki(s)}`;
}

const BIRIMLER = {
  tr: { sa: 'sa', dk: 'dk', sn: 'sn' },
  en: { sa: 'h', dk: 'min', sn: 's' },
};

// Toplam süre: 3725 -> "1 sa 2 dk" / "1 h 2 min"
export function uzunSure(saniye) {
  if (!saniye || !Number.isFinite(saniye)) return '?';
  const b = BIRIMLER[aktifDil()] ?? BIRIMLER.en;
  const sa = Math.floor(saniye / 3600);
  const d = Math.floor((saniye % 3600) / 60);
  const s = Math.floor(saniye % 60);
  if (sa) return `${sa} ${b.sa} ${d} ${b.dk}`;
  if (d) return s ? `${d} ${b.dk} ${s} ${b.sn}` : `${d} ${b.dk}`;
  return `${s} ${b.sn}`;
}

// "1:30" -> 90, "1:02:03" -> 3723, "45" -> 45. Geçersizse NaN.
export function zamanCoz(metin) {
  const parcalar = String(metin).trim().split(':');
  if (parcalar.length > 3 || parcalar.some((p) => !/^\d+(\.\d+)?$/.test(p))) return NaN;
  return parcalar.reduce((toplam, p) => toplam * 60 + Number(p), 0);
}

// 90 -> "1:30", 3723 -> "1:02:03"
export function zamanYaz(saniye) {
  const sa = Math.floor(saniye / 3600);
  const d = Math.floor((saniye % 3600) / 60);
  const s = Math.floor(saniye % 60);
  const iki = (n) => String(n).padStart(2, '0');
  return sa ? `${sa}:${iki(d)}:${iki(s)}` : `${d}:${iki(s)}`;
}

// Videonun bir kısmı: "1:30-2:45" -> { bas: 90, bit: 165, ... }
// sure verilirse (saniye) bitişin videonun içinde kaldığı da kontrol edilir.
export function kisimCoz(metin, sure) {
  const m = String(metin ?? '').trim().match(/^([\d:.]+)\s*-\s*([\d:.]+)$/);
  if (!m) throw new Error(t('kisimBicim'));
  const bas = zamanCoz(m[1]);
  const bit = zamanCoz(m[2]);
  if (!Number.isFinite(bas) || !Number.isFinite(bit)) throw new Error(t('kisimBicim'));
  if (bit <= bas) throw new Error(t('kisimSira'));
  if (sure && bas >= sure) throw new Error(t('kisimDisinda', { sure: zamanYaz(sure) }));
  const gercekBit = sure ? Math.min(bit, sure) : bit;
  return {
    bas,
    bit: gercekBit,
    // yt-dlp --download-sections biçimi
    ytdlp: `*${bas}-${gercekBit}`,
    // dosya adına eklenecek kısım (Windows ":" kabul etmediği için ".")
    dosyaEki: ` [${zamanYaz(bas).replace(/:/g, '.')}-${zamanYaz(gercekBit).replace(/:/g, '.')}]`,
    metin: `${zamanYaz(bas)}-${zamanYaz(gercekBit)}`,
  };
}
