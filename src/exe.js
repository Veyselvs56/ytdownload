// Program tek dosyalık .exe olarak mı çalışıyor? (bkz. exe/derle.js)
// .exe'yi kullananlar çoğunlukla çift tıklayarak açar; o zaman pencere,
// iş bitince ya da hata olunca hemen kapanmamalı.

import sea from 'node:sea';
import { t } from './dil.js';

export const exeMi = sea.isSea();
// Parametresiz açıldıysa büyük ihtimalle çift tıklanmıştır.
export const ciftTikMi = exeMi && process.argv.length <= 2;

export async function kapanmadanBekle() {
  if (!ciftTikMi || !process.stdin.isTTY) return;
  console.log(`\n${t('kapatmakIcin')}`);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  await new Promise((coz) => process.stdin.once('data', coz));
}
