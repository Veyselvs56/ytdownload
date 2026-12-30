// Asıl indirme işi: yt-dlp'yi alt süreç olarak başlatır, çıktısını satır satır
// okur ve kendi ilerleme çubuğumuza çevirir.

import { spawn } from 'node:child_process';
import { statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import cliProgress from 'cli-progress';
import { ffmpegYolu } from './ffmpeg.js';
import pc from 'picocolors';
import { ytdlpYolu, ortam, calistir, ortakArgumanlar, ffmpegKontrol } from './ytdlp.js';
import { boyut, kalanSure } from './bicim.js';
import { sadelestir, hatalariBirlestir } from './hatalar.js';
import { altyaziSecenekleri } from './altyazi.js';
import { arsivDosyasi, arsiveEkle } from './ayarlar.js';
import { altyazilariKes } from './altyazikes.js';
import { t } from './dil.js';

// yt-dlp'nin çıktısında kendi satırlarımızı tanımak için işaretler.
const ISARET_ILERLEME = '[YTDOWNLOAD_ILERLEME]';
const ISARET_BASLIK = '[YTDOWNLOAD_BASLIK]';
const ISARET_BITTI = '[YTDOWNLOAD_BITTI]';
const ISARET_ISLENIYOR = '[YTDOWNLOAD_ISLENIYOR]';

// Kullanıcının yazdığı klasörü düzeltir: tırnakları atar, ~ işaretini ev
// klasörüne çevirir (Windows'ta kabuk bunu yapmıyor), mutlak yola çevirir.
// Klasör yerine bir dosya verilmişse hata verir.
export function klasoruCoz(yol) {
  let temiz = String(yol ?? '').trim().replace(/^["']|["']$/g, '');
  if (!temiz) temiz = '.';
  if (temiz === '~' || temiz.startsWith('~/') || temiz.startsWith('~\\')) {
    temiz = path.join(os.homedir(), temiz.slice(1));
  }
  const mutlak = path.resolve(temiz);
  try {
    if (!statSync(mutlak).isDirectory()) throw new Error(t('klasorDegil', { yol: mutlak }));
  } catch (hata) {
    if (hata.code !== 'ENOENT') throw hata; // yoksa yt-dlp kendisi oluşturur
  }
  return mutlak;
}

// Kalite değerini doğrular: 144-4320 arası tam sayı ya da boş.
export function kaliteCoz(deger) {
  if (deger === undefined || deger === null || deger === '' || deger === 0) return 0;
  const n = Number(String(deger).replace(/p$/i, ''));
  if (!Number.isInteger(n) || n < 144 || n > 4320) throw new Error(t('gecersizKalite', { deger }));
  return n;
}

// Hangi formatın indirileceğini belirleyen argümanlar (indirme ve boyut
// tahmini aynı seçimi kullansın diye ayrı tutuluyor).
export function formatArgumanlari({ mp3 = false, kalite } = {}) {
  if (mp3) {
    // Sadece sesi al, ffmpeg ile en yüksek kalitede mp3'e çevir.
    return ['-f', 'ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '0'];
  }
  // Görüntü ve ses ayrı gelir (DASH); ikisini seçip mp4 içinde birleştir.
  // Sıralama: önce çözünürlük (istenen sınıra kadar), aynı çözünürlükte
  // H.264 + AAC tercih edilir; böylece dosya telefonda/WhatsApp'ta da açılır.
  const res = kalite ? `res:${Number(kalite)}` : 'res';
  return ['-f', 'bv*+ba/b', '-S', `${res},vcodec:h264,acodec:aac`, '--merge-output-format', 'mp4'];
}

// Seçeneklerden yt-dlp argümanlarını oluşturur.
//   playlist:    true ise liste olarak indirilir
//   secim:       "1-10,15" gibi --playlist-items metni (sadece playlist'te)
//   altyazilar:  ["tr", "en"] — .srt olarak kaydedilir, mp4'e de gömülür
//   kisim:       kisimCoz() sonucu — videonun sadece bir kısmı
//   yeniler:     true ise arşivde olan (daha önce indirilen) videolar atlanır
//   kapaksiz:    true ise kapak resmi ve bilgiler gömülmez
export function argumanlariHazirla(url, secenekler = {}) {
  const { playlist = false, secim, mp3 = false, altyazilar = [], kisim, yeniler, kapaksiz } = secenekler;
  const klasor = klasoruCoz(secenekler.klasor);
  const ek = kisim?.dosyaEki ?? '';
  const a = [...formatArgumanlari(secenekler)];

  a.push(
    ...ortakArgumanlar(),
    '--ffmpeg-location', ffmpegYolu,
    '-P', klasor,
    '-o', playlist ? `%(playlist_title)s/%(playlist_index)03d - %(title)s${ek}.%(ext)s` : `%(title)s${ek}.%(ext)s`,
    '--no-mtime',
    // Kendi çıktımızı üretmek için yt-dlp'nin normal çıktısını susturup
    // sadece işaretli satırları yazdırıyoruz.
    '--quiet', '--progress', '--newline', '--no-simulate',
    '--progress-template',
    `download:${ISARET_ILERLEME}%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s|%(progress.speed)s|%(progress.eta)s|%(info.vcodec)s`,
    '--print', `before_dl:${ISARET_BASLIK}%(title)s`,
    '--print', `post_process:${ISARET_ISLENIYOR}%(title)s`,
    // Arşive yazabilmek için video kimliğini de alıyoruz: "youtube abc123<TAB>yol"
    '--print', `after_move:${ISARET_BITTI}%(extractor_key)s %(id)s\t%(filepath)s`
  );

  // Kapak resmi ve bilgiler (başlık, sanatçı/kanal, tarih).
  if (!kapaksiz) {
    a.push('--embed-metadata', '--embed-thumbnail', '--convert-thumbnails', 'jpg');
    // Müzik çalarlarda kapak kare görünsün diye mp3'te resmi ortadan kare kırpıyoruz.
    if (mp3) {
      // (yt-dlp wiki'sindeki tarif: kısa kenar kadar kare)
      a.push('--ppa', `ThumbnailsConvertor+FFmpeg_o:-c:v mjpeg -vf crop="'if(gt(ih,iw),iw,ih)':'if(gt(iw,ih),ih,iw)'"`);
    }
  }

  // Altyazılar: elle eklenmiş varsa o, yoksa otomatik olan alınır.
  if (altyazilar.length && !mp3) {
    a.push(
      '--write-subs', '--write-auto-subs',
      '--sub-langs', altyazilar.join(','),
      '--convert-subs', 'srt',
      '--embed-subs'
    );
  }

  // Videonun bir kısmı. Kesimin tam istenen saniyede olması için kesim
  // noktalarına anahtar kare eklenir (biraz daha yavaş ama doğru).
  // Altyazıyı sonradan biz kestiğimiz için dosyalar her seferinde baştan yazılır.
  // Bölüm listesi videonun tamamına ait: eklenirse oynatıcılar süreyi yanlış (uzun) gösterir.
  if (kisim) {
    a.push('--download-sections', kisim.ytdlp, '--force-keyframes-at-cuts', '--force-overwrites', '--no-embed-chapters');
  }

  if (yeniler) a.push('--download-archive', arsivDosyasi);

  if (playlist) {
    a.push('--yes-playlist', '--ignore-errors');
    if (secim) a.push('--playlist-items', secim);
  } else {
    a.push('--no-playlist');
  }

  a.push(url);
  return a;
}

function sayi(deger) {
  const n = Number(deger);
  return Number.isFinite(n) ? n : 0;
}

// İndirmeyi başlatır.
//   secenekler.adet: kaç video indirileceği (biliniyorsa [3/10] sayacı için)
// Döner: { dosyalar, hatalar, toplamBayt, atlanan }
export function indir(url, secenekler = {}) {
  ffmpegKontrol(ffmpegYolu);
  const argumanlar = argumanlariHazirla(url, { ...secenekler, kalite: kaliteCoz(secenekler.kalite) });
  const adet = secenekler.adet;

  return new Promise((coz, reddet) => {
    const baslangic = Date.now();
    const surec = spawn(ytdlpYolu, argumanlar, { env: ortam() });
    surec.stdout.setEncoding('utf8');
    surec.stderr.setEncoding('utf8');

    const cubuk = new cliProgress.SingleBar(
      {
        format: `  {etiket} ${pc.cyan('{bar}')} {percentage}% | {inen} / {toplam} | {hiz} | ${t('kalan')} {kalan}`,
        barCompleteChar: '█',
        barIncompleteChar: '░',
        barsize: 28,
        hideCursor: true,
        clearOnComplete: true,
      },
      cliProgress.Presets.shades_classic
    );
    let cubukAcik = false;
    let oncekiInen = 0;
    let sira = 0;
    const dosyalar = [];
    const hatalar = [];
    let stderrTampon = '';

    function cubuguKapat() {
      if (cubukAcik) {
        cubuk.stop();
        cubukAcik = false;
      }
    }

    // Ctrl+C: çubuğu kapat (imleç gizli kalmasın), yt-dlp'yi durdur, bilgi ver.
    // Yarım kalan dosyalar (.part) silinmez; aynı komutla kaldığı yerden devam eder.
    const durdur = () => {
      cubuguKapat();
      process.stdout.write('\x1b[?25h');
      surec.kill();
      console.log(pc.yellow(`\n■ ${t('durduruldu')}`));
      process.exit(130);
    };
    process.once('SIGINT', durdur);

    const etiketSes = `♪ ${t('etiketSes')}`.padEnd(11);
    const etiketGoruntu = `▣ ${t('etiketGoruntu')}`.padEnd(11);

    const satirlar = readline.createInterface({ input: surec.stdout });
    satirlar.on('line', (satir) => {
      if (satir.startsWith(ISARET_BASLIK)) {
        cubuguKapat();
        sira++;
        const sayac = secenekler.playlist ? pc.dim(`[${sira}${adet ? `/${adet}` : ''}] `) : '';
        console.log(`${sayac}${pc.bold('▶')} ${satir.slice(ISARET_BASLIK.length)}`);
        // Kesmede yt-dlp ara ilerleme vermiyor; ekran donmuş gibi görünmesin.
        if (secenekler.kisim) console.log(pc.dim(`  ✂ ${t('kisimBekle')}`));
      } else if (satir.startsWith(ISARET_ILERLEME)) {
        const parcalar = satir.slice(ISARET_ILERLEME.length).split('|');
        const [inen, toplam, tahmini, hiz, kalan] = parcalar.slice(0, 5).map(sayi);
        const vcodec = parcalar[5];
        const hedef = toplam || tahmini || 1;
        const etiket = secenekler.mp3 || vcodec === 'none' ? etiketSes : etiketGoruntu;

        // Görüntü bitip ses başlayınca baytlar sıfırlanır: çubuğu yeniden aç.
        if (!cubukAcik || inen < oncekiInen) {
          cubuguKapat();
          cubuk.start(hedef, 0, { etiket, inen: '0 B', toplam: boyut(hedef), hiz: '?', kalan: '--:--' });
          cubukAcik = true;
        }
        oncekiInen = inen;
        cubuk.setTotal(hedef);
        cubuk.update(Math.min(inen, hedef), {
          etiket,
          inen: boyut(inen),
          toplam: boyut(hedef),
          hiz: hiz ? `${boyut(hiz)}/s` : '?',
          kalan: kalanSure(kalan),
        });
      } else if (satir.startsWith(ISARET_ISLENIYOR)) {
        cubuguKapat();
        console.log(pc.dim(`  ⚙ ${t(secenekler.mp3 ? 'mp3eDonusturuluyor' : 'birlestiriliyor')}`));
      } else if (satir.startsWith(ISARET_BITTI)) {
        cubuguKapat();
        const icerik = satir.slice(ISARET_BITTI.length);
        const sekme = icerik.indexOf('\t');
        const [site, videoId] = icerik.slice(0, sekme).split(' ');
        const yol = icerik.slice(sekme + 1);
        dosyalar.push(yol);
        // "Sadece yeniler" için arşive yaz. --download-archive verildiyse yt-dlp
        // kendisi yazar; videonun sadece bir kısmı indirildiyse yazmıyoruz.
        if (!secenekler.yeniler && !secenekler.kisim) arsiveEkle(site, videoId);
        let dosyaBoyutu = '';
        try {
          dosyaBoyutu = pc.dim(` (${boyut(statSync(yol).size)})`);
        } catch {}
        console.log(`  ${pc.green('✔')} ${yol}${dosyaBoyutu}`);
      }
    });

    // stderr'i satır satır işle. Uyarılar (WARNING) genelde kullanıcıyı
    // ilgilendirmez; YTDOWNLOAD_DEBUG=1 ile görülebilir. Hatalar sadeleştirilir.
    surec.stderr.on('data', (d) => {
      stderrTampon += d;
      const satirlar = stderrTampon.split(/\r?\n/);
      stderrTampon = satirlar.pop();
      for (const s of satirlar) {
        if (s.startsWith('ERROR')) {
          hatalar.push(s);
          if (secenekler.playlist) {
            cubuguKapat();
            console.log(`  ${pc.red('✖')} ${pc.red(sadelestir(s))}`);
          }
        } else if (process.env.YTDOWNLOAD_DEBUG && s.trim()) {
          cubuguKapat();
          console.log(pc.dim(s));
        }
      }
    });

    surec.on('error', (hata) => {
      process.off('SIGINT', durdur);
      reddet(hata);
    });
    surec.on('close', async (kod) => {
      cubuguKapat();
      if (kod === 0 && secenekler.kisim && secenekler.altyazilar?.length && !secenekler.mp3) {
        try {
          for (const yol of dosyalar) await altyazilariKes(ffmpegYolu, yol, secenekler.kisim, baslangic);
        } catch {
          console.log(pc.yellow(`  ${t('altyaziKesilemedi')}`));
        }
      }
      process.off('SIGINT', durdur);
      if (stderrTampon.startsWith('ERROR')) hatalar.push(stderrTampon);
      // Aynı videonun hatası birden çok kez gelebilir; sayarken tekrarı at.
      hatalar.splice(0, hatalar.length, ...new Set(hatalar));
      const toplamBayt = dosyalar.reduce((top, y) => {
        try {
          return top + statSync(y).size;
        } catch {
          return top;
        }
      }, 0);
      // Arşivde olduğu için atlananlar: hiç başlamamış ve hata da vermemiş videolar.
      const atlanan = secenekler.yeniler && adet ? Math.max(0, adet - sira - hatalar.length) : 0;

      // Listede bazı videolar indirilemese de inenler varsa başarı say.
      if (kod === 0 || (secenekler.playlist && (dosyalar.length > 0 || atlanan > 0))) {
        return coz({ dosyalar, hatalar, toplamBayt, atlanan });
      }
      reddet(new Error(hatalariBirlestir(hatalar) || t('ytdlpKapandi', { kod })));
    });
  });
}

// Tek videonun bilgisini çeker: başlık, süre, kanal ve mevcut altyazılar.
export async function bilgiAl(url) {
  const cikti = await calistir([...ortakArgumanlar(), '--no-playlist', '--skip-download', '-J', url]);
  const v = JSON.parse(cikti);
  return {
    baslik: v.title,
    sure: v.duration_string ?? '',
    saniye: Number(v.duration) || 0,
    kanal: v.uploader ?? v.channel ?? '',
    altyazilar: altyaziSecenekleri(v),
  };
}

// Seçilen kalitede dosyanın yaklaşık boyutunu döndürür (bayt, bilinmiyorsa 0).
export async function boyutTahmini(url, secenekler = {}) {
  const cikti = await calistir([
    ...formatArgumanlari(secenekler),
    ...ortakArgumanlar(),
    '--no-playlist',
    '--skip-download',
    '--print', '%(filesize,filesize_approx)s|||%(height)s|||%(duration)s',
    url,
  ]);
  const [bayt, yukseklik, sure] = cikti.split('\n')[0].split('|||').map(Number);
  let tahmin = bayt || 0;
  // Sadece bir kısım indirilecekse boyutu orantıla.
  if (tahmin && secenekler.kisim && sure) tahmin = (tahmin * (secenekler.kisim.bit - secenekler.kisim.bas)) / sure;
  return { bayt: tahmin, yukseklik: yukseklik || 0 };
}
