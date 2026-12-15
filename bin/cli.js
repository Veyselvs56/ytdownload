#!/usr/bin/env node
// Giriş noktası. package.json'daki "bin" alanı bu dosyayı gösterir;
// npm kurulumda bunu `ytindir` komutu olarak PATH'e bağlar.

import { readFileSync } from 'node:fs';
import { Command } from 'commander';
import cliProgress from 'cli-progress';
import pc from 'picocolors';
import { kuruluMu, indirYtdlp, guncelle, surum, ytdlpYolu } from '../src/ytdlp.js';
import { indir } from '../src/indir.js';
import { etkilesimliMod } from '../src/etkilesimli.js';
import { bannerGoster } from '../src/banner.js';

const paket = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

// yt-dlp yoksa bir kereye mahsus indir.
async function hazirla() {
  if (kuruluMu()) return;
  console.log(pc.cyan('İlk çalıştırma: yt-dlp indiriliyor (bir kereye mahsus)...'));
  const cubuk = new cliProgress.SingleBar({ format: '  {bar} {percentage}%', hideCursor: true });
  let basladi = false;
  await indirYtdlp({
    ilerleme: (inen, toplam) => {
      if (!basladi) {
        cubuk.start(toplam || 1, 0);
        basladi = true;
      }
      cubuk.update(inen);
    },
  });
  if (basladi) cubuk.stop();
  console.log(pc.green('✔ yt-dlp hazır ve doğrulandı.\n'));
}

function hataGoster(hata) {
  console.error(pc.red(`\n✖ ${hata.message}`));
  if (/Sign in|bot|HTTP Error 403/i.test(hata.message)) {
    console.error(pc.yellow('İpucu: `ytindir guncelle` komutuyla yt-dlp\'yi güncellemeyi dene.'));
  }
  process.exit(1);
}

const program = new Command();

program
  .name('ytindir')
  .description(paket.description)
  .version(paket.version, '-v, --version', 'sürümü göster')
  .helpOption('-h, --help', 'yardımı göster')
  .argument('[link]', 'YouTube linki (boş bırakırsan etkileşimli mod açılır)')
  .option('-m, --mp3', 'sadece sesi mp3 olarak indir')
  .option('-k, --kalite <piksel>', 'en yüksek çözünürlük, örn. 1080, 720')
  .option('-o, --klasor <yol>', 'kaydedilecek klasör', '.')
  .option('-p, --playlist', 'link bir oynatma listesiyse tamamını indir')
  .addHelpText(
    'after',
    `
Örnekler:
  $ ytindir                                   etkileşimli mod
  $ ytindir https://youtu.be/XXXX             en iyi kalitede video
  $ ytindir https://youtu.be/XXXX --mp3       sadece ses
  $ ytindir https://youtu.be/XXXX -k 720 -o ~/Videolar
  $ ytindir guncelle                          yt-dlp'yi güncelle

Not: Sadece indirme hakkına sahip olduğun içerikler için kullan.`
  )
  .action(async (link, secenekler) => {
    try {
      bannerGoster(paket.version);
      await hazirla();
      if (!link) return await etkilesimliMod();
      const dosyalar = await indir(link, secenekler);
      console.log(pc.green(`\nBitti! ${dosyalar.length} dosya indirildi.`));
    } catch (hata) {
      hataGoster(hata);
    }
  });

program
  .command('guncelle')
  .description("yt-dlp'yi en son sürüme güncelle (YouTube bir şeyi değiştirince işe yarar)")
  .action(async () => {
    try {
      await hazirla();
      console.log(await guncelle());
    } catch (hata) {
      hataGoster(hata);
    }
  });

program
  .command('bilgi')
  .description('araç ve yt-dlp hakkında bilgi göster')
  .action(async () => {
    bannerGoster(paket.version);
    console.log(`ytindir  ${paket.version}`);
    console.log(`yt-dlp   ${kuruluMu() ? await surum() : pc.dim('henüz indirilmedi')}`);
    console.log(`konum    ${ytdlpYolu}`);
  });

program.parseAsync();
