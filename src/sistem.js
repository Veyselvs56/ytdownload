// İşletim sistemiyle ilgili küçük işler: pano, klasör açma, klasör penceresi.
// Hiçbiri şart değil; başarısız olurlarsa program normal çalışmaya devam eder.

import { execFile, spawn } from 'node:child_process';
import path from 'node:path';

const windows = process.platform === 'win32';

function ciktiAl(komut, args, secenekler = {}) {
  return new Promise((coz) => {
    execFile(komut, args, { encoding: 'utf8', windowsHide: true, ...secenekler }, (hata, cikti) =>
      coz(hata ? '' : cikti.trim())
    );
  });
}

function powershell(betik, secenekler) {
  // Türkçe harfler bozulmasın diye çıktı UTF-8 alınır.
  const tam = `[Console]::OutputEncoding=[Text.Encoding]::UTF8; ${betik}`;
  const kod = Buffer.from(tam, 'utf16le').toString('base64');
  return ciktiAl('powershell.exe', ['-NoProfile', '-STA', '-EncodedCommand', kod], secenekler);
}

// Metin tek bir YouTube linkiyse onu döndürür.
export function youtubeLinki(metin) {
  const m = String(metin ?? '').trim();
  return /^https?:\/\/((www|m|music)\.)?(youtube\.com|youtu\.be)\/\S+$/i.test(m) ? m : undefined;
}

// Panoya kopyalanmış YouTube linki (yoksa undefined). Pano başka bir şey içeriyorsa kullanılmaz.
export async function panodakiLink() {
  const sure = { timeout: 3000 };
  if (windows) return youtubeLinki(await powershell('Get-Clipboard -Raw', sure));
  if (process.platform === 'darwin') return youtubeLinki(await ciktiAl('pbpaste', [], sure));
  return youtubeLinki((await ciktiAl('wl-paste', ['-n'], sure)) || (await ciktiAl('xclip', ['-o', '-sel', 'c'], sure)));
}

// Kopyalanan link kutuya hazır yazılır. Kullanıcı alışkanlıkla üstüne bir link
// daha yapıştırırsa ikisi bitişir; o durumda sonradan yapıştırılan geçerlidir.
export function linkleriAyir(girdi, hazir) {
  let metin = String(girdi ?? '').trim();
  if (hazir && metin.startsWith(hazir) && /^https?:\/\//.test(metin.slice(hazir.length))) {
    metin = metin.slice(hazir.length);
  }
  return [...new Set(metin.split(/\s+/).filter(Boolean))];
}

// Dosyayı klasöründe seçili olarak gösterir.
export function klasordeGoster(dosya) {
  const ayrik = { detached: true, stdio: 'ignore' };
  let surec;
  if (windows) surec = spawn('explorer.exe', [`/select,"${dosya}"`], { ...ayrik, windowsVerbatimArguments: true });
  else if (process.platform === 'darwin') surec = spawn('open', ['-R', dosya], ayrik);
  else surec = spawn('xdg-open', [path.dirname(dosya)], ayrik);
  surec.on('error', () => {});
  surec.unref();
}

// Windows'un klasör seçme penceresi. İptal edilirse undefined döner.
export const klasorPenceresiVar = windows;
export async function klasorSec(baslangic, baslik) {
  const tirnak = (s) => `'${s.replace(/'/g, "''")}'`;
  const secilen = await powershell(
    `Add-Type -AssemblyName System.Windows.Forms;
     $f = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false };
     $p = New-Object System.Windows.Forms.FolderBrowserDialog;
     $p.Description = ${tirnak(baslik)}; $p.SelectedPath = ${tirnak(baslangic)};
     if ($p.ShowDialog($f) -eq 'OK') { $p.SelectedPath }`
  );
  return secilen || undefined;
}
