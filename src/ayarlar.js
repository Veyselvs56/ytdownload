// Kalıcı ayarlar ve dosya yolları. Her şey ~/.ytdownload klasöründe durur:
//   ~/.ytdownload/bin/yt-dlp(.exe)  indirme motoru
//   ~/.ytdownload/ayarlar.json      kullanıcı tercihleri (ör. dil)
//   ~/.ytdownload/arsiv.txt         indirilen videoların listesi ("sadece yeniler" için)

import { readFileSync, writeFileSync, mkdirSync, appendFileSync, existsSync, renameSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const anaKlasor = path.join(os.homedir(), '.ytdownload');

// Araç eskiden "ytindir" adındaydı: eski klasör varsa ayarlar ve arşiv taşınsın.
const eskiKlasor = path.join(os.homedir(), '.ytindir');
if (existsSync(eskiKlasor) && !existsSync(anaKlasor)) {
  try {
    renameSync(eskiKlasor, anaKlasor);
  } catch {
    // taşınamazsa yeni klasörle sıfırdan başlanır
  }
}

export const arsivDosyasi = path.join(anaKlasor, 'arsiv.txt');
const ayarDosyasi = path.join(anaKlasor, 'ayarlar.json');

export function ayarOku() {
  try {
    return JSON.parse(readFileSync(ayarDosyasi, 'utf8'));
  } catch {
    return {};
  }
}

export function ayarYaz(anahtar, deger) {
  const ayarlar = ayarOku();
  ayarlar[anahtar] = deger;
  mkdirSync(anaKlasor, { recursive: true });
  writeFileSync(ayarDosyasi, `${JSON.stringify(ayarlar, null, 2)}\n`);
}

// yt-dlp'nin --download-archive biçimi: her satırda "youtube <video_id>".
// Site adı küçük harfle yazılır; video kodu büyük/küçük harfe duyarlıdır, olduğu gibi kalır.
export function arsiveEkle(site, id) {
  try {
    const satir = `${site.toLowerCase()} ${id}`;
    mkdirSync(anaKlasor, { recursive: true });
    if (existsSync(arsivDosyasi) && readFileSync(arsivDosyasi, 'utf8').split(/\r?\n/).includes(satir)) return;
    appendFileSync(arsivDosyasi, `${satir}\n`);
  } catch {
    // arşive yazılamaması indirmeyi bozmasın
  }
}
