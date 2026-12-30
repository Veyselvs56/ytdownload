// Programın simgesini çizer: kırmızı yuvarlak köşeli kare, içinde beyaz indirme oku.
// Resim dosyası taşımamak için PNG'leri burada üretip .ico biçiminde paketliyoruz.

import { deflateSync, crc32 as zlibCrc } from 'node:zlib';

function parca(tur, veri) {
  const govde = Buffer.concat([Buffer.from(tur), veri]);
  const boy = Buffer.alloc(4);
  boy.writeUInt32BE(veri.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlibCrc(govde));
  return Buffer.concat([boy, govde, crc]);
}

// (x, y) 0-1 arasında: o noktanın rengi [r, g, b] ya da saydam (null).
function renk(x, y) {
  const r = 0.2;
  const dx = Math.max(r - x, x - (1 - r), 0);
  const dy = Math.max(r - y, y - (1 - r), 0);
  if (Math.hypot(dx, dy) > r) return null;
  const govde = Math.abs(x - 0.5) < 0.075 && y > 0.18 && y < 0.5;
  const uc = y >= 0.42 && y < 0.67 && Math.abs(x - 0.5) < 0.67 - y;
  const taban = y > 0.74 && y < 0.83 && Math.abs(x - 0.5) < 0.26;
  if (govde || uc || taban) return [255, 255, 255];
  return [225 - 45 * y, 40 - 10 * y, 50 + 10 * y];
}

export function png(n) {
  const K = 4; // kenarlar yumuşasın diye her piksel 4x4 örneklenir
  const satirlar = [];
  for (let y = 0; y < n; y++) {
    const satir = Buffer.alloc(1 + n * 4);
    for (let x = 0; x < n; x++) {
      const top = [0, 0, 0];
      let dolu = 0;
      for (let i = 0; i < K * K; i++) {
        const c = renk((x + ((i % K) + 0.5) / K) / n, (y + (Math.floor(i / K) + 0.5) / K) / n);
        if (!c) continue;
        dolu++;
        c.forEach((v, j) => (top[j] += v));
      }
      if (dolu) top.forEach((v, j) => (satir[1 + x * 4 + j] = Math.round(v / dolu)));
      satir[1 + x * 4 + 3] = Math.round((255 * dolu) / (K * K));
    }
    satirlar.push(satir);
  }
  const baslik = Buffer.alloc(13);
  baslik.writeUInt32BE(n, 0);
  baslik.writeUInt32BE(n, 4);
  baslik.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    parca('IHDR', baslik),
    parca('IDAT', deflateSync(Buffer.concat(satirlar), { level: 9 })),
    parca('IEND', Buffer.alloc(0)),
  ]);
}

export function ico(boylar = [16, 24, 32, 48, 64, 128, 256]) {
  const resimler = boylar.map(png);
  const baslik = Buffer.alloc(6 + 16 * boylar.length);
  baslik.writeUInt16LE(1, 2);
  baslik.writeUInt16LE(boylar.length, 4);
  let yer = baslik.length;
  boylar.forEach((n, i) => {
    const o = 6 + 16 * i;
    baslik[o] = baslik[o + 1] = n === 256 ? 0 : n;
    baslik.writeUInt16LE(1, o + 4);
    baslik.writeUInt16LE(32, o + 6);
    baslik.writeUInt32LE(resimler[i].length, o + 8);
    baslik.writeUInt32LE(yer, o + 12);
    yer += resimler[i].length;
  });
  return Buffer.concat([baslik, ...resimler]);
}
