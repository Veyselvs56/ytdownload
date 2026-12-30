// Tek dosyalık Windows programı üretir: dist/ytdownload.exe  (npm run exe)
//
//   1) esbuild bütün kodu tek dosyada toplar,
//   2) Node bunu ffmpeg ile birlikte bir "blob"a çevirir,
//   3) postject blob'u node.exe'nin bir kopyasına yerleştirir,
//   4) simge ve sürüm bilgisi yazılır (sıra önemli: tersi yer değiştirme
//      tablosunu bozuk gösteren bir uyarı veriyor).

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import ffmpegStatic from 'ffmpeg-static';
import { inject } from 'postject';
import * as ResEdit from 'resedit';
import { ico } from './simge.js';

if (process.platform !== 'win32') throw new Error('.exe sadece Windows\'ta derlenebilir.');

const kok = path.join(import.meta.dirname, '..');
const dist = path.join(kok, 'dist');
const gecici = path.join(dist, 'gecici');
const cikti = path.join(dist, 'ytdownload.exe');
const { version } = JSON.parse(readFileSync(path.join(kok, 'package.json'), 'utf8'));
const ara = (ad) => path.join(gecici, ad);
rmSync(dist, { recursive: true, force: true });
mkdirSync(gecici, { recursive: true });

console.log('1/4 kod paketleniyor');
await build({
  entryPoints: [path.join(import.meta.dirname, 'giris.js')],
  outfile: ara('program.cjs'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  define: { YT_SURUM: JSON.stringify(version) },
  logOverride: { 'empty-import-meta': 'silent' }, // sadece npm sürümünde kullanılan satır
  plugins: [
    {
      // .exe'de ffmpeg-static'in yolu geçersiz; ffmpeg programın içinden çıkarılır.
      name: 'ffmpeg-static-yok',
      setup(b) {
        b.onResolve({ filter: /^ffmpeg-static$/ }, () => ({ path: 'yok', namespace: 'bos' }));
        b.onLoad({ filter: /.*/, namespace: 'bos' }, () => ({ contents: 'export default null' }));
      },
    },
  ],
});

console.log('2/4 ffmpeg sıkıştırılıyor');
const ffmpeg = readFileSync(ffmpegStatic);
writeFileSync(ara('ffmpeg.gz'), gzipSync(ffmpeg, { level: 9 }));
writeFileSync(ara('ozet.txt'), createHash('sha256').update(ffmpeg).digest('hex').slice(0, 8));
writeFileSync(
  ara('sea.json'),
  JSON.stringify({
    main: ara('program.cjs'),
    output: ara('blob'),
    disableExperimentalSEAWarning: true,
    assets: { 'ffmpeg.gz': ara('ffmpeg.gz'), 'ffmpeg-ozet': ara('ozet.txt') },
  })
);
execFileSync(process.execPath, ['--experimental-sea-config', ara('sea.json')], { stdio: 'inherit' });

console.log('3/4 program yerleştiriliyor');
copyFileSync(process.execPath, cikti);
await inject(cikti, 'NODE_SEA_BLOB', readFileSync(ara('blob')), {
  sentinelFuse: 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2',
});

console.log('4/4 simge ve sürüm bilgisi yazılıyor');
const exe = ResEdit.NtExecutable.from(readFileSync(cikti), { ignoreCert: true });
const kaynak = ResEdit.NtExecutableResource.from(exe);
const simge = ResEdit.Data.IconFile.from(ico());
const grup = ResEdit.Resource.IconGroupEntry.fromEntries(kaynak.entries)[0];
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
  kaynak.entries,
  grup?.id ?? 1,
  grup?.lang ?? 1033,
  simge.icons.map((i) => i.data)
);
const [bilgi] = ResEdit.Resource.VersionInfo.fromEntries(kaynak.entries);
const surum = [...version.split('.').map(Number), 0];
bilgi.setFileVersion(...surum);
bilgi.setProductVersion(...surum);
for (const dil of bilgi.getAllLanguagesForStringValues()) {
  bilgi.setStringValues(dil, {
    FileDescription: 'ytdownload',
    ProductName: 'ytdownload',
    CompanyName: 'Veyselvs56',
    LegalCopyright: 'MIT © Veyselvs56',
    OriginalFilename: 'ytdownload.exe',
    InternalName: 'ytdownload',
  });
}
bilgi.outputToResourceEntries(kaynak.entries);
kaynak.outputResource(exe);
writeFileSync(cikti, Buffer.from(exe.generate()));
rmSync(gecici, { recursive: true, force: true });

const son = readFileSync(cikti);
const ozet = createHash('sha256').update(son).digest('hex');
writeFileSync(`${cikti}.sha256`, `${ozet}  ytdownload.exe\n`);
console.log(`✔ ${cikti} (${(son.length / 1048576).toFixed(1)} MB)`);
