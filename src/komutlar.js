// Komut satırı: komutlar, seçenekler ve yardım ekranı.
// bin/cli.js, Node sürümünü kontrol ettikten sonra bu dosyayı yükler.
//
// İki dil: arayüz diline göre yardımda Türkçe (--kalite) ya da İngilizce
// (--quality) seçenek adları görünür; diğer dildeki adlar gizli olarak her
// zaman çalışır.

import { readFileSync } from 'node:fs';
import { Command, Option } from 'commander';
import cliProgress from 'cli-progress';
import pc from 'picocolors';
import { kuruluMu, indirYtdlp, guncelle, surum, ytdlpYolu, tarayiciAyarla, gerekirseGuncelle } from './ytdlp.js';
import { indir, kaliteCoz, bilgiAl } from './indir.js';
import { etkilesimliMod } from './etkilesimli.js';
import { bannerGoster } from './banner.js';
import { listeBilgisi, secimiCoz, playlistItemsMetni, sadeceListeMi } from './liste.js';
import { altyaziDilleriCoz, altyaziTuru } from './altyazi.js';
import { boyut, uzunSure, kisimCoz } from './bicim.js';
import { ayarYaz } from './ayarlar.js';
import { exeMi, kapanmadanBekle } from './exe.js';
import { ffmpegHazirla } from './ffmpeg.js';
import { t, aktifDil, dilBelirle, DILLER } from './dil.js';

// .exe'de package.json yoktur; sürüm derlerken YT_SURUM olarak gömülür.
const paket =
  typeof YT_SURUM === 'string'
    ? { version: YT_SURUM }
    : JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const tr = dilBelirle() === 'tr';

// yt-dlp yoksa bir kereye mahsus indir; varsa ve eskiyse güncelle.
async function hazirla() {
  await ffmpegHazirla(() => console.log(pc.dim(t('ffmpegHazirlaniyor'))));
  if (kuruluMu()) {
    await gerekirseGuncelle({
      basladi: () => process.stdout.write(pc.dim(t('ytdlpGuncelleniyor'))),
      bitti: (sonuc) => console.log(pc.dim(` ${sonuc}`)),
    });
    return;
  }
  console.log(pc.cyan(t('ilkCalistirma')));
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
  console.log(pc.green(`✔ ${t('ytdlpHazir')}\n`));
}

async function hataGoster(hata) {
  console.error(pc.red(`\n✖ ${hata.message.split('\n').join('\n  ')}`));
  await kapanmadanBekle();
  process.exit(1);
}

// ── Seçenek tanımları ─────────────────────────────────────────────────────
// [Türkçe bayrak, İngilizce bayrak, açıklama anahtarı]
const SECENEKLER = [
  ['-m, --mp3', '-m, --mp3', 'oMp3'],
  ['-k, --kalite <piksel>', '-q, --quality <pixels>', 'oKalite'],
  ['-o, --klasor <yol>', '-o, --output <folder>', 'oKlasor'],
  ['-p, --playlist', '-p, --playlist', 'oPlaylist'],
  ['--ilk <sayi>', '--first <n>', 'oIlk'],
  ['--son <sayi>', '--last <n>', 'oSon'],
  ['--sec <numaralar>', '--select <numbers>', 'oSec'],
  ['--yeni', '--new-only', 'oYeni'],
  ['-s, --altyazi <diller>', '-s, --subs <langs>', 'oAltyazi'],
  ['--kes <aralik>', '--cut <range>', 'oKes'],
  ['--kapaksiz', '--skip-cover', 'oKapaksiz'],
  ['-a, --dosya <txt>', '-a, --batch <file>', 'oDosya'],
  ['-t, --tarayici <ad>', '-b, --browser <name>', 'oTarayici'],
  ['--dil <tr|en>', '--lang <tr|en>', 'oDil'],
];

const kisaBayrak = (b) => b.match(/^(-\w),/)?.[1];
const uzunBayrak = (b) => b.replace(/^-\w,\s*/, '');

// Bir komuta iki dilli seçenekleri ekler.
function seceneklerEkle(komut, liste) {
  const gorulenKisalar = new Set(liste.map(([trB, enB]) => kisaBayrak(tr ? trB : enB)).filter(Boolean));
  for (const [trB, enB, aciklama] of liste) {
    const [gorunen, gizli] = tr ? [trB, enB] : [enB, trB];
    komut.option(gorunen, t(aciklama));
    if (gizli === gorunen) continue;
    // Gizli seçenek: kısa harfi görünenlerle çakışmıyorsa onu da tut.
    const kisa = kisaBayrak(gizli);
    komut.addOption(new Option(kisa && !gorulenKisalar.has(kisa) ? gizli : uzunBayrak(gizli)).hideHelp());
  }
  return komut;
}

// İki dildeki adlardan hangisi verildiyse onu al.
function oku(o) {
  return {
    mp3: o.mp3,
    kalite: o.kalite ?? o.quality,
    klasor: o.klasor ?? o.output,
    playlist: o.playlist,
    ilk: o.ilk ?? o.first,
    son: o.son ?? o.last,
    sec: o.sec ?? o.select,
    yeniler: Boolean(o.yeni ?? o.newOnly),
    altyazi: o.altyazi ?? o.subs,
    kes: o.kes ?? o.cut,
    kapaksiz: Boolean(o.kapaksiz ?? o.skipCover),
    dosya: o.dosya ?? o.batch,
    tarayici: o.tarayici ?? o.browser,
  };
}

// Komut satırındaki --ilk / --son / --sec seçeneklerini tek bir seçim metnine çevirir.
function secimIfadesi({ ilk, son, sec }) {
  const verilen = [ilk && `ilk ${ilk}`, son && `son ${son}`, sec].filter(Boolean);
  if (verilen.length > 1) throw new Error(t('tekSecimKullan'));
  return verilen[0];
}

// Bir dosyadaki linkleri okur (boş satırlar ve # ile başlayanlar atlanır).
function dosyadanLinkler(dosya) {
  let metin;
  try {
    metin = readFileSync(dosya, 'utf8');
  } catch {
    throw new Error(t('dosyaOkunamadi', { dosya }));
  }
  return metin
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('#'));
}

// Tek bir linki indirir (gerekirse oynatma listesi olarak).
async function linkIndir(link, s) {
  const ifade = secimIfadesi(s);
  const playlist = Boolean(s.playlist || ifade || sadeceListeMi(link));
  if (playlist && s.kisim) throw new Error(t('kesListeOlmaz'));
  let secim;
  let adet;

  if (playlist) {
    console.log(pc.dim(t('listeAliniyor')));
    const liste = await listeBilgisi(link);
    if (!liste.videolar.length) throw new Error(t('listeBos'));
    const siralar = secimiCoz(ifade ?? 'hepsi', liste.videolar.length);
    secim = playlistItemsMetni(siralar);
    adet = siralar.length;
    const sure = siralar.reduce((top, n) => top + liste.videolar[n - 1].sure, 0);
    console.log(
      `${pc.bold(liste.baslik)} ${pc.dim(`· ${t('videoSayisi', { n: liste.videolar.length })}`)}\n` +
        `${pc.cyan(t('indirilecek', { n: adet }))}${pc.dim(` (${secim})${sure ? ` · ${t('toplamSure', { sure: uzunSure(sure) })}` : ''}`)}` +
        `${s.yeniler ? pc.dim(` · ${t('sadeceYenilerKisa')}`) : ''}\n`
    );
  }

  return indir(link, { ...s, playlist, secim, adet, yeniler: playlist && s.yeniler });
}

// ── Program ───────────────────────────────────────────────────────────────
const program = new Command();

program
  .name('ytdownload')
  .description(t('aciklama'))
  .version(paket.version, '-v, --version', t('oSurum'))
  .helpOption('-h, --help', t('oYardim'))
  .helpCommand(false)
  .argument(tr ? '[linkler...]' : '[links...]', t('aLinkler'))
  .usage(tr ? '[seçenekler] [linkler...]  |  ytdownload <komut>' : '[options] [links...]  |  ytdownload <command>')
  .showHelpAfterError(pc.dim(t('yardimIcin')))
  // Yardım ekranı başlıkları (commander bunları İngilizce yazıyor).
  .configureHelp({
    styleTitle: (baslik) =>
      tr
        ? { 'Usage:': 'Kullanım:', 'Arguments:': 'Argümanlar:', 'Options:': 'Seçenekler:', 'Commands:': 'Komutlar:' }[baslik] ?? baslik
        : baslik,
  });
seceneklerEkle(program, SECENEKLER);
program.addHelpText('after', t('yardimOrnekler'));

program.action(async (linkler, o) => {
  try {
    const s = oku(o);
    bannerGoster(paket.version);
    tarayiciAyarla(s.tarayici);
    s.kalite = kaliteCoz(s.kalite);
    s.altyazilar = altyaziDilleriCoz(s.altyazi);
    if (s.dosya) linkler = [...linkler, ...dosyadanLinkler(s.dosya)];
    linkler = [...new Set(linkler)];
    await hazirla();
    if (!linkler.length) {
      await etkilesimliMod();
      // Panodan/menüden kalan açık girdi pencereyi açık tutmasın.
      if (exeMi) process.exit(0);
      return;
    }

    if (s.kes) {
      if (linkler.length > 1) throw new Error(t('kesTekLink'));
      const video = await bilgiAl(linkler[0]);
      s.kisim = kisimCoz(s.kes, video.saniye);
    }

    // Birden fazla link: sırayla indir, biri hata verse de diğerlerine devam et.
    const toplam = { dosyalar: [], hatalar: 0, bayt: 0, atlanan: 0 };
    for (const [i, link] of linkler.entries()) {
      if (linkler.length > 1) console.log(pc.bold(`\n[${i + 1}/${linkler.length}] ${link}`));
      try {
        const sonuc = await linkIndir(link, s);
        toplam.dosyalar.push(...sonuc.dosyalar);
        toplam.hatalar += sonuc.hatalar.length;
        toplam.bayt += sonuc.toplamBayt;
        toplam.atlanan += sonuc.atlanan;
      } catch (hata) {
        if (linkler.length === 1) throw hata;
        console.log(pc.red(`  ✖ ${hata.message}`));
        toplam.hatalar++;
      }
    }

    if (toplam.atlanan) console.log(pc.dim(`\n${t('atlandi', { n: toplam.atlanan })}`));
    if (toplam.hatalar) console.log(pc.yellow(`\n${t('indirilemedi', { n: toplam.hatalar })}`));
    if (!toplam.dosyalar.length && !toplam.atlanan) throw new Error(t('hicbirLinkInmedi'));
    if (!toplam.dosyalar.length) return console.log(pc.green(`\n✔ ${t('yeniYok')}`));
    console.log(pc.green(`\n${t('bitti', { n: toplam.dosyalar.length, boyut: boyut(toplam.bayt) })}`));
  } catch (hata) {
    await hataGoster(hata);
  }
});

// Alt komut: Türkçe ve İngilizce adıyla (biri ad, diğeri takma ad).
function altKomut(trAd, enAd) {
  return program.command(tr ? trAd : enAd).alias(tr ? enAd : trAd);
}
const tarayiciSecenegi = [['-t, --tarayici <ad>', '-b, --browser <name>', 'oTarayici']];

seceneklerEkle(altKomut('liste', 'list'), tarayiciSecenegi)
  .description(t('kListe'))
  .argument('<link>', t('aListeLinki'))
  .action(async (link, o) => {
    try {
      tarayiciAyarla(oku(o).tarayici);
      await hazirla();
      const liste = await listeBilgisi(link);
      const genislik = String(liste.videolar.length).length;
      const ek = [t('videoSayisi', { n: liste.videolar.length }), liste.toplamSure && uzunSure(liste.toplamSure), liste.kanal];
      console.log(`\n${pc.bold(liste.baslik)} ${pc.dim(`· ${ek.filter(Boolean).join(' · ')}`)}\n`);
      for (const v of liste.videolar) {
        const no = pc.cyan(String(v.sira).padStart(genislik, ' '));
        console.log(`  ${no}  ${v.baslik}${v.sure ? pc.dim(`  ${uzunSure(v.sure)}`) : ''}`);
      }
      console.log(pc.dim(`\n${t('indirmekIcinOrnek', { link })}`));
    } catch (hata) {
      await hataGoster(hata);
    }
  });

seceneklerEkle(altKomut('altyazilar', 'subs'), tarayiciSecenegi)
  .description(t('kAltyazilar'))
  .argument('<link>', t('aVideoLinki'))
  .action(async (link, o) => {
    try {
      tarayiciAyarla(oku(o).tarayici);
      await hazirla();
      const video = await bilgiAl(link);
      console.log(`\n${pc.bold(video.baslik)}\n`);
      if (!video.altyazilar.length) return console.log(pc.yellow(t('altyaziYok')));
      for (const a of video.altyazilar) {
        console.log(`  ${pc.cyan(a.kod.padEnd(8))} ${a.ad} ${pc.dim(`· ${altyaziTuru(a.tur)}`)}`);
      }
      const ornek = video.altyazilar
        .slice(0, 2)
        .map((a) => a.kod)
        .join(',');
      console.log(pc.dim(`\n${t('altyaziIndirmeOrnek', { link, diller: ornek })}`));
    } catch (hata) {
      await hataGoster(hata);
    }
  });

altKomut('guncelle', 'update')
  .description(t('kGuncelle'))
  .action(async () => {
    try {
      await hazirla();
      console.log(await guncelle());
    } catch (hata) {
      await hataGoster(hata);
    }
  });

altKomut('dil', 'lang')
  .description(t('kDil'))
  .argument('<kod>', DILLER.join(' | '))
  .action((kod) => {
    const k = String(kod).toLowerCase();
    if (!DILLER.includes(k)) return hataGoster(new Error(t('bilinmeyenDil', { kod, liste: DILLER.join(', ') })));
    ayarYaz('dil', k);
    dilBelirle(['--dil', k]);
    console.log(pc.green(`✔ ${t('dilKaydedildi')}`));
  });

altKomut('bilgi', 'info')
  .description(t('kBilgi'))
  .action(async () => {
    bannerGoster(paket.version);
    console.log(`ytdownload  ${paket.version}`);
    console.log(`yt-dlp   ${kuruluMu() ? await surum() : pc.dim(t('henuzIndirilmedi'))}`);
    console.log(`${t('konum').padEnd(8)} ${ytdlpYolu}`);
    console.log(`${t('dilEtiket').padEnd(8)} ${aktifDil()}`);
  });

program.parseAsync();
