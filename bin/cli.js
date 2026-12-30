#!/usr/bin/env node
// Giriş noktası. package.json'daki "bin" alanı bu dosyayı gösterir;
// npm kurulumda bunu `ytdownload` komutu olarak PATH'e bağlar.
//
// Bu dosya bilerek küçük: önce Node sürümünü kontrol eder, sonra asıl
// programı yükler. Böylece eski Node'da anlaşılmaz bir çökme yerine
// Türkçe bir açıklama görünür.

const [ana, ara] = process.versions.node.split('.').map(Number);
if (ana < 20 || (ana === 20 && ara < 12)) {
  console.error(
    `ytdownload için Node.js 20.12 ya da daha yenisi gerekiyor (sendeki: ${process.versions.node}).\n` +
      'Güncellemek için: https://nodejs.org'
  );
  process.exit(1);
}

await import('../src/komutlar.js');
