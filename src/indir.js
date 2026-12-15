// Asıl indirme işi: yt-dlp'yi alt süreç olarak başlatır, çıktısını satır satır
// okur ve kendi ilerleme çubuğumuza çevirir.

import { spawn } from 'node:child_process';
import readline from 'node:readline';
import cliProgress from 'cli-progress';
import ffmpegYolu from 'ffmpeg-static';
import pc from 'picocolors';
import { ytdlpYolu, ortam, calistir, ortakArgumanlar } from './ytdlp.js';

// yt-dlp'nin çıktısında kendi satırlarımızı tanımak için işaretler.
const ISARET_ILERLEME = '[YTINDIR_ILERLEME]';
const ISARET_BASLIK = '[YTINDIR_BASLIK]';
const ISARET_BITTI = '[YTINDIR_BITTI]';

// Seçeneklerden yt-dlp argümanlarını oluşturur.
export function argumanlariHazirla(url, { mp3 = false, kalite, klasor = '.', playlist = false } = {}) {
  const a = [];

  if (mp3) {
    // Sadece sesi al, ffmpeg ile en yüksek kalitede mp3'e çevir.
    a.push('-f', 'ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '0');
  } else {
    // Görüntü ve ses ayrı gelir (DASH); ikisini seçip mp4 içinde birleştir.
    // Sıralama: önce çözünürlük (istenen sınıra kadar), aynı çözünürlükte
    // H.264 + AAC tercih edilir; böylece dosya telefonda/WhatsApp'ta da açılır.
    const res = kalite ? `res:${Number(kalite)}` : 'res';
    a.push(
      '-f', 'bv*+ba/b',
      '-S', `${res},vcodec:h264,acodec:aac`,
      '--merge-output-format', 'mp4'
    );
  }

  a.push(
    ...ortakArgumanlar(),
    '--ffmpeg-location', ffmpegYolu,
    '-P', klasor,
    '-o', playlist ? '%(playlist_title)s/%(playlist_index)03d - %(title)s.%(ext)s' : '%(title)s.%(ext)s',
    playlist ? '--yes-playlist' : '--no-playlist',
    '--no-mtime',
    // Kendi çıktımızı üretmek için yt-dlp'nin normal çıktısını susturup
    // sadece işaretli satırları yazdırıyoruz.
    '--quiet', '--progress', '--newline', '--no-simulate',
    '--progress-template',
    `download:${ISARET_ILERLEME}%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s|%(progress.speed)s|%(progress.eta)s`,
    '--print', `before_dl:${ISARET_BASLIK}%(title)s`,
    '--print', `after_move:${ISARET_BITTI}%(filepath)s`,
    url
  );
  return a;
}

function sayi(deger) {
  const n = Number(deger);
  return Number.isFinite(n) ? n : 0;
}

function boyut(bayt) {
  if (!bayt) return '?';
  const birimler = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bayt >= 1024 && i < birimler.length - 1) {
    bayt /= 1024;
    i++;
  }
  return `${bayt.toFixed(1)} ${birimler[i]}`;
}

function sure(saniye) {
  if (!saniye) return '--:--';
  const d = Math.floor(saniye / 60);
  const s = Math.floor(saniye % 60);
  return `${String(d).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// İndirmeyi başlatır; bitince indirilen dosyaların listesini döndürür.
export function indir(url, secenekler = {}) {
  const argumanlar = argumanlariHazirla(url, secenekler);

  return new Promise((coz, reddet) => {
    const surec = spawn(ytdlpYolu, argumanlar, { env: ortam() });

    const cubuk = new cliProgress.SingleBar(
      {
        format: `  ${pc.cyan('{bar}')} {percentage}% | {inen}/{toplam} | {hiz} | kalan {kalan}`,
        barCompleteChar: '█',
        barIncompleteChar: '░',
        hideCursor: true,
        clearOnComplete: true,
      },
      cliProgress.Presets.shades_classic
    );
    let cubukAcik = false;
    let oncekiInen = 0;
    const dosyalar = [];
    let hataMetni = '';

    function cubuguKapat() {
      if (cubukAcik) {
        cubuk.stop();
        cubukAcik = false;
      }
    }

    const satirlar = readline.createInterface({ input: surec.stdout });
    satirlar.on('line', (satir) => {
      if (satir.startsWith(ISARET_BASLIK)) {
        cubuguKapat();
        console.log(`${pc.bold('▶')} ${satir.slice(ISARET_BASLIK.length)}`);
      } else if (satir.startsWith(ISARET_ILERLEME)) {
        const [inen, toplam, tahmini, hiz, kalan] = satir
          .slice(ISARET_ILERLEME.length)
          .split('|')
          .map(sayi);
        const hedef = toplam || tahmini || 1;

        // Görüntü bitip ses başlayınca baytlar sıfırlanır: çubuğu yeniden aç.
        if (!cubukAcik || inen < oncekiInen) {
          cubuguKapat();
          cubuk.start(hedef, 0);
          cubukAcik = true;
        }
        oncekiInen = inen;
        cubuk.setTotal(hedef);
        cubuk.update(Math.min(inen, hedef), {
          inen: boyut(inen),
          toplam: boyut(hedef),
          hiz: hiz ? `${boyut(hiz)}/s` : '?',
          kalan: sure(kalan),
        });
      } else if (satir.startsWith(ISARET_BITTI)) {
        cubuguKapat();
        const yol = satir.slice(ISARET_BITTI.length);
        dosyalar.push(yol);
        console.log(`  ${pc.green('✔')} ${yol}`);
      }
    });

    surec.stderr.on('data', (d) => {
      const metin = d.toString();
      hataMetni += metin;
      // Uyarıları göster ama çubuğun üstüne yazmasın.
      if (/WARNING/.test(metin) && !cubukAcik) process.stderr.write(pc.yellow(metin));
    });

    surec.on('error', reddet);
    surec.on('close', (kod) => {
      cubuguKapat();
      if (kod === 0) return coz(dosyalar);
      const temiz = hataMetni
        .split('\n')
        .filter((s) => s.includes('ERROR'))
        .join('\n');
      reddet(new Error(temiz || hataMetni.trim() || `yt-dlp ${kod} koduyla kapandı`));
    });
  });
}

// İndirmeden önce başlık ve süreyi gösterebilmek için kısa bilgi çeker.
export async function bilgiAl(url) {
  const cikti = await calistir([
    ...ortakArgumanlar(),
    '--no-playlist',
    '--skip-download',
    '--print', '%(title)s|||%(duration_string)s|||%(uploader)s',
    url,
  ]);
  const [baslik, sureMetni, kanal] = cikti.split('\n')[0].split('|||');
  return { baslik, sure: sureMetni, kanal };
}
