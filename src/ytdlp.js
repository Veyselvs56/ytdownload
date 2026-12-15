// yt-dlp programını yönetir: bulur, yoksa resmi GitHub sürümünden indirir,
// SHA-256 ile doğrular ve güncel tutar.
//
// Neden postinstall'da değil de ilk çalıştırmada indiriyoruz?
// Kurulum sırasında kod çalıştırmak hem güvenlik açısından şüpheli görünür
// hem de bazı ortamlarda (--ignore-scripts) hiç çalışmaz.

import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile, rename, chmod, unlink } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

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

// Programı kullanıcının ev klasöründe saklıyoruz (~/.ytindir/bin).
// Böylece paket güncellense de yeniden indirmek gerekmez.
export const klasor = path.join(os.homedir(), '.ytindir', 'bin');
export const ytdlpYolu = path.join(
  klasor,
  process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
);

export function kuruluMu() {
  return existsSync(ytdlpYolu);
}

async function getir(adres) {
  const cevap = await fetch(adres, { redirect: 'follow' });
  if (!cevap.ok) {
    throw new Error(`İndirilemedi (${cevap.status}): ${adres}`);
  }
  return cevap;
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
  if (!satir) throw new Error(`${ad} için özet bulunamadı.`);
  const beklenen = satir[0].toLowerCase();

  // 2) Programı indir (ilerleme bildirerek).
  const cevap = await getir(`${SURUM_ADRESI}/${ad}`);
  const toplam = Number(cevap.headers.get('content-length')) || 0;
  const parcalar = [];
  let inen = 0;
  for await (const parca of cevap.body) {
    parcalar.push(parca);
    inen += parca.length;
    ilerleme?.(inen, toplam);
  }
  const veri = Buffer.concat(parcalar);

  // 3) Doğrula: özet tutmuyorsa dosyayı asla kaydetme.
  const gercek = createHash('sha256').update(veri).digest('hex');
  if (gercek !== beklenen) {
    throw new Error('Doğrulama başarısız: indirilen dosyanın özeti tutmuyor.');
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
    surec.on('close', (kod) =>
      kod === 0 ? coz(cikti.trim()) : reddet(new Error(hata.trim() || `yt-dlp ${kod} koduyla kapandı`))
    );
  });
}

// Türkçe karakterler bozulmasın diye yt-dlp'yi (Python) UTF-8 modunda çalıştırıyoruz.
export function ortam() {
  return { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' };
}

// Her yt-dlp çağrısına eklenen ortak argümanlar.
export function ortakArgumanlar() {
  return [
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
