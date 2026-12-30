// Videonun bir kısmı indirildiğinde altyazıyı da o kısma göre keser.
// yt-dlp videoyu kesiyor ama altyazıyı tam bırakıyor; düzeltilmezse yazılar
// videonun başından başlar ve konuşmaya uymaz.

import { execFile } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ZAMAN = /(\d+):(\d\d):(\d\d)[,.](\d{3}) --> (\d+):(\d\d):(\d\d)[,.](\d{3})/;
const ms = (sa, dk, sn, m) => ((+sa * 60 + +dk) * 60 + +sn) * 1000 + +m;
const iki = (n, u = 2) => String(n).padStart(u, '0');
const yaz = (t) =>
  `${iki(Math.floor(t / 3600000))}:${iki(Math.floor(t / 60000) % 60)}:${iki(Math.floor(t / 1000) % 60)},${iki(t % 1000, 3)}`;

// srt metninden bas-bit (saniye) arasını alır ve zamanları sıfırdan başlatır.
export function srtKes(metin, bas, bit) {
  const b = Math.round(bas * 1000);
  const s = Math.round(bit * 1000);
  const cikti = [];
  let acik = null;
  const satirlar = metin.replace(/^\uFEFF/, '').split(/\r?\n/);
  for (const [i, satir] of satirlar.entries()) {
    const m = satir.match(ZAMAN);
    if (m) {
      const ilk = Math.max(ms(...m.slice(1, 5)), b);
      const son = Math.min(ms(...m.slice(5, 9)), s);
      acik = son > ilk ? { zaman: `${yaz(ilk - b)} --> ${yaz(son - b)}`, yazilar: [] } : null;
      if (acik) cikti.push(acik);
    } else if (acik && satir.trim() && !(/^\d+$/.test(satir) && ZAMAN.test(satirlar[i + 1] ?? ''))) {
      acik.yazilar.push(satir);
    }
  }
  return cikti
    .filter((c) => c.yazilar.length)
    .map((c, i) => `${i + 1}\n${c.zaman}\n${c.yazilar.join('\n')}\n`)
    .join('\n');
}

function ffmpeg(yol, args) {
  return new Promise((coz, reddet) => {
    execFile(yol, ['-hide_banner', '-nostdin', ...args], { maxBuffer: 64 * 1024 * 1024 }, (hata, _, stderr) =>
      hata && args.includes('-y') ? reddet(hata) : coz(stderr)
    );
  });
}

// Videonun yanındaki .srt dosyalarını ve mp4'e gömülü altyazıları keser.
//   baslangic: indirmenin başladığı an; daha eski .srt dosyalarına dokunulmaz.
export async function altyazilariKes(ffmpegYolu, video, { bas, bit }, baslangic) {
  const klasor = path.dirname(video);
  const kok = `${path.basename(video, path.extname(video))}.`;
  for (const ad of readdirSync(klasor)) {
    const yol = path.join(klasor, ad);
    if (!ad.startsWith(kok) || !ad.endsWith('.srt') || statSync(yol).mtimeMs < baslangic) continue;
    writeFileSync(yol, srtKes(readFileSync(yol, 'utf8'), bas, bit));
  }

  const bilgi = await ffmpeg(ffmpegYolu, ['-i', video]);
  const adet = (bilgi.match(/Stream #.*: Subtitle:/g) ?? []).length;
  if (!adet) return;

  const gecici = mkdtempSync(path.join(os.tmpdir(), 'ytdownload-'));
  const yeni = `${video}.altyazi.mp4`;
  try {
    const girdiler = [];
    const esleme = [];
    for (let i = 0; i < adet; i++) {
      const srt = path.join(gecici, `${i}.srt`);
      await ffmpeg(ffmpegYolu, ['-y', '-i', video, '-map', `0:s:${i}`, srt]);
      const kesik = srtKes(readFileSync(srt, 'utf8'), bas, bit);
      if (!kesik) continue; // bu kısımda konuşma yok
      writeFileSync(srt, kesik);
      const n = girdiler.length / 2;
      girdiler.push('-i', srt);
      // Dil bilgisi eski altyazı kanalından alınır.
      esleme.push('-map', `${n + 1}:0`, `-map_metadata:s:s:${n}`, `0:s:s:${i}`);
    }
    await ffmpeg(ffmpegYolu, [
      '-y', '-i', video, ...girdiler,
      '-map', '0:v', '-map', '0:a?', ...esleme,
      '-c', 'copy', '-c:s', 'mov_text', yeni,
    ]);
    renameSync(yeni, video);
  } finally {
    rmSync(gecici, { recursive: true, force: true });
    rmSync(yeni, { force: true });
  }
}
