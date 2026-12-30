// ffmpeg'in yeri. npm kurulumunda ffmpeg-static paketinden gelir;
// .exe'de programın içinde sıkıştırılmış durur ve ilk açılışta ~/.ytdownload/bin'e çıkarılır.

import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import sea from 'node:sea';
import paketYolu from 'ffmpeg-static';
import { anaKlasor } from './ayarlar.js';

// Dosya adında özet var: yeni .exe başka bir ffmpeg getirirse o da çıkarılır.
const ozet = sea.isSea() ? sea.getAsset('ffmpeg-ozet', 'utf8') : '';
export const ffmpegYolu = sea.isSea() ? path.join(anaKlasor, 'bin', `ffmpeg-${ozet}.exe`) : paketYolu;

export async function ffmpegHazirla(basladi) {
  if (!sea.isSea() || existsSync(ffmpegYolu)) return;
  basladi?.();
  mkdirSync(path.dirname(ffmpegYolu), { recursive: true });
  // Yarım dosya kalmasın diye önce geçici ada yaz.
  const gecici = `${ffmpegYolu}.${process.pid}`;
  writeFileSync(gecici, gunzipSync(Buffer.from(sea.getAsset('ffmpeg.gz'))), { mode: 0o755 });
  renameSync(gecici, ffmpegYolu);
}
