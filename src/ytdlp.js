// yt-dlp programını yönetir: bulur, yoksa resmi GitHub sürümünden indirir,
// SHA-256 ile doğrular ve güncel tutar.
//
// Neden postinstall'da değil de ilk çalıştırmada indiriyoruz?
// Kurulum sırasında kod çalıştırmak hem güvenlik açısından şüpheli görünür
// hem de bazı ortamlarda (--ignore-scripts) hiç çalışmaz.

import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, statSync, utimesSync } from 'node:fs';
import { mkdir, writeFile, rename, chmod, unlink } from 'node:fs/promises';
import path from 'node:path';
import { hatalariBirlestir } from './hatalar.js';
import { anaKlasor } from './ayarlar.js';
import { exeMi } from './exe.js';
import { t } from './dil.js';

const SURUM_ADRESI = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download';

// Her işletim sistemi için yt-dlp'nin yayınladığı dosya adı.
function dosyaAdi() {
  switch (process.platform) {
    case 'win32':
      return 'yt-dlp.exe';
    case 'darwin':
      return 'yt-dlp_macos';
    default:
      return process.arch === 'arm64' ? 'yt-dlp_linux_aarch64' : 'yt-dlp_linux';
  }
}

// Programı kullanıcının ev klasöründe saklıyoruz (~/.ytdownload/bin).
// Böylece paket güncellense de yeniden indirmek gerekmez.
export const klasor = path.join(anaKlasor, 'bin');
export const ytdlpYolu = path.join(
  klasor,
  process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
);

export function kuruluMu() {
  return existsSync(ytdlpYolu);
}

async function getir(adres) {
  let cevap;
  try {
    // İnternet takılırsa sonsuza kadar beklemesin.
    cevap = await fetch(adres, { redirect: 'follow', signal: AbortSignal.timeout(5 * 60_000) });
  } catch {
    throw new Error(t('ytdlpInternetYok'));
  }
  if (!cevap.ok) {
    throw new Error(t('ytdlpGithubHata', { kod: cevap.status }));
  }
  return cevap;
}

// ffmpeg, ffmpeg-static paketiyle kurulumda gelir. Kurulum script'leri
// engellendiyse (--ignore-scripts) dosya olmaz; bunu baştan söyleyelim.
export function ffmpegKontrol(ffmpegYolu) {
  if (!ffmpegYolu || !existsSync(ffmpegYolu)) {
    throw new Error(t('ffmpegYok'));
  }
}

// yt-dlp 7 günden eskiyse sessizce güncelle (YouTube sık değiştiği için).
// Güncelleme başarısız olursa (internet yok vb.) eski sürümle devam edilir.
const GUNCELLEME_ARALIGI = 7 * 24 * 60 * 60 * 1000;
export async function gerekirseGuncelle({ basladi, bitti } = {}) {
  if (process.env.YTDOWNLOAD_UPDATE === '0') return false;
  let yas;
  try {
    yas = Date.now() - statSync(ytdlpYolu).mtimeMs;
  } catch {
    return false;
  }
  if (yas < GUNCELLEME_ARALIGI) return false;
  basladi?.();
  try {
    const cikti = await calistir(['-U']);
    bitti?.(/up to date/i.test(cikti) ? t('zatenGuncel') : t('guncellendi'));
  } catch {
    bitti?.(t('guncellenemedi'));
  }
  // "Zaten güncel" durumunda dosya değişmez; bir hafta daha sormamak için tarihini yenile.
  try {
    const simdi = new Date();
    utimesSync(ytdlpYolu, simdi, simdi);
  } catch {}
  return true;
}

// yt-dlp'yi indirir ve resmi SHA2-256SUMS dosyasıyla karşılaştırır.
export async function indirYtdlp({ ilerleme } = {}) {
  const ad = dosyaAdi();
  await mkdir(klasor, { recursive: true });

  // 1) Resmi özet (checksum) listesini al.
  const ozetMetni = await (await getir(`${SURUM_ADRESI}/SHA2-256SUMS`)).text();
  const satir = ozetMetni
    .split('\n')
    .map((s) => s.trim().split(/\s+/))
    .find(([, isim]) => isim === ad);
  if (!satir) throw new Error(t('ozetYok', { ad }));
  const beklenen = satir[0].toLowerCase();

  // 2) Programı indir (ilerleme bildirerek).
  const cevap = await getir(`${SURUM_ADRESI}/${ad}`);
  const toplam = Number(cevap.headers.get('content-length')) || 0;
  const parcalar = [];
  let inen = 0;
  try {
    for await (const parca of cevap.body) {
      parcalar.push(parca);
      inen += parca.length;
      ilerleme?.(inen, toplam);
    }
  } catch {
    throw new Error(t('baglantiKoptu'));
  }
  const veri = Buffer.concat(parcalar);

  // 3) Doğrula: özet tutmuyorsa dosyayı asla kaydetme.
  const gercek = createHash('sha256').update(veri).digest('hex');
  if (gercek !== beklenen) {
    throw new Error(t('dogrulamaBasarisiz'));
  }

  // 4) Önce geçici dosyaya yaz, sonra yerine taşı (yarım dosya kalmasın).
  const gecici = `${ytdlpYolu}.indiriliyor`;
  await writeFile(gecici, veri);
  if (process.platform !== 'win32') await chmod(gecici, 0o755);
  if (existsSync(ytdlpYolu)) await unlink(ytdlpYolu);
  await rename(gecici, ytdlpYolu);
}

// yt-dlp'yi çalıştırıp bütün çıktısını döndürür (kısa komutlar için).
export function calistir(argumanlar) {
  return new Promise((coz, reddet) => {
    const surec = spawn(ytdlpYolu, argumanlar, { env: ortam() });
    // Çok baytlı harfler parça sınırında bölünmesin diye metin olarak oku.
    surec.stdout.setEncoding('utf8');
    surec.stderr.setEncoding('utf8');
    let cikti = '';
    let hata = '';
    surec.stdout.on('data', (d) => (cikti += d));
    surec.stderr.on('data', (d) => (hata += d));
    surec.on('error', reddet);
    surec.on('close', (kod) => {
      if (kod === 0) return coz(cikti.trim());
      // Sadece ERROR satırlarını kısa ve anlaşılır hâliyle göster.
      const hatalar = hata.split(/\r?\n/).filter((s) => s.startsWith('ERROR'));
      reddet(new Error(hatalariBirlestir(hatalar) || hata.trim() || t('ytdlpKapandi', { kod })));
    });
  });
}

// Türkçe karakterler bozulmasın diye yt-dlp'yi (Python) UTF-8 modunda çalıştırıyoruz.
export function ortam() {
  return {
    ...process.env,
    PYTHONUTF8: '1',
    PYTHONIOENCODING: 'utf-8',
    // .exe'de ayrı bir Node yok: yt-dlp bizi Node yerine çağırır (bkz. exe/giris.js).
    // --permission, YouTube'dan gelen kodun dosyalara erişmesini engeller.
    ...(exeMi ? { YTDOWNLOAD_JS: '1', NODE_OPTIONS: '--permission' } : {}),
  };
}

// --tarayici seçeneği: yt-dlp çerezleri bu tarayıcıdan okur (bot kontrolü,
// yaş sınırı gibi giriş gerektiren durumlar için).
export const TARAYICILAR = ['chrome', 'edge', 'firefox', 'brave', 'opera', 'vivaldi', 'chromium', 'safari'];
let tarayici;
export function tarayiciAyarla(ad) {
  if (!ad) return;
  const kucuk = String(ad).toLowerCase();
  if (!TARAYICILAR.includes(kucuk)) {
    throw new Error(t('bilinmeyenTarayici', { ad, liste: TARAYICILAR.join(', ') }));
  }
  tarayici = kucuk;
}

// Her yt-dlp çağrısına eklenen ortak argümanlar.
export function ortakArgumanlar() {
  return [
    ...(tarayici ? ['--cookies-from-browser', tarayici] : []),
    // Windows'ta yt-dlp çıktıyı varsayılan olarak cp1254 ile yazıyor ve
    // "ö, ü, ı" gibi harfler bozuluyor; UTF-8'e zorluyoruz.
    '--encoding', 'utf-8',
    // yt-dlp, YouTube'un oynatıcı kodundaki imza/`n` fonksiyonlarını çözmek için
    // bir JavaScript çalıştırıcısına ihtiyaç duyuyor. Zaten Node içinde
    // çalıştığımız için ayrıca Deno kurdurmak yerine kendi Node'umuzu veriyoruz.
    '--js-runtimes', `node:${process.execPath}`,
  ];
}

export async function surum() {
  return calistir(['--version']);
}

// yt-dlp'nin kendi güncelleme özelliğini kullanır (o da imzayı doğrular).
export async function guncelle() {
  return calistir(['-U']);
}
