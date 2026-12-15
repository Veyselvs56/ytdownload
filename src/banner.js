// Program açılınca gösterilen karşılama ekranı (banner).
// Büyük yazılar figlet'in "ANSI Shadow" yazı tipiyle üretildi.
// Takma adı değiştirmek istersen GELISTIRICI sabitini değiştir; büyük yazıyı
// yeniden üretmek için: npx figlet -f "ANSI Shadow" "YENIAD"

import pc from 'picocolors';

export const GELISTIRICI = 'Veyselvs56';

// Geniş terminallerde gösterilen büyük takma ad.
const BUYUK_YAZI = [
  "██╗   ██╗███████╗██╗   ██╗███████╗███████╗██╗    ██╗   ██╗███████╗███████╗ ██████╗",
  "██║   ██║██╔════╝╚██╗ ██╔╝██╔════╝██╔════╝██║    ██║   ██║██╔════╝██╔════╝██╔════╝",
  "██║   ██║█████╗   ╚████╔╝ ███████╗█████╗  ██║    ██║   ██║███████╗███████╗███████╗",
  "╚██╗ ██╔╝██╔══╝    ╚██╔╝  ╚════██║██╔══╝  ██║    ╚██╗ ██╔╝╚════██║╚════██║██╔═══██╗",
  " ╚████╔╝ ███████╗   ██║   ███████║███████╗███████╗╚████╔╝ ███████║███████║╚██████╔╝",
  "  ╚═══╝  ╚══════╝   ╚═╝   ╚══════╝╚══════╝╚══════╝ ╚═══╝  ╚══════╝╚══════╝ ╚═════╝"
];

// Dar terminallerde (ör. 80 sütun altı) bunun yerine araç adı gösterilir.
const KUCUK_YAZI = [
  "██╗   ██╗████████╗██╗███╗   ██╗██████╗ ██╗██████╗",
  "╚██╗ ██╔╝╚══██╔══╝██║████╗  ██║██╔══██╗██║██╔══██╗",
  " ╚████╔╝    ██║   ██║██╔██╗ ██║██║  ██║██║██████╔╝",
  "  ╚██╔╝     ██║   ██║██║╚██╗██║██║  ██║██║██╔══██╗",
  "   ██║      ██║   ██║██║ ╚████║██████╔╝██║██║  ██║",
  "   ╚═╝      ╚═╝   ╚═╝╚═╝  ╚═══╝╚═════╝ ╚═╝╚═╝  ╚═╝"
];

// Satır satır kırmızıdan pembeye, oradan maviye geçen renkler.
const RENKLER = [pc.red, pc.red, pc.magenta, pc.magenta, pc.cyan, pc.cyan];

function genislik(satirlar) {
  return Math.max(...satirlar.map((s) => s.length));
}

function ortala(metin, gorunenUzunluk, alan) {
  return ' '.repeat(Math.max(0, Math.floor((alan - gorunenUzunluk) / 2))) + metin;
}

export function bannerGoster(surum) {
  // Çıktı bir dosyaya ya da başka programa yönlendiriliyorsa süsleme yapma.
  if (!process.stdout.isTTY || process.env.YTINDIR_BANNER === '0') return;

  const sutun = process.stdout.columns || 80;
  const yazi = genislik(BUYUK_YAZI) + 2 <= sutun ? BUYUK_YAZI : KUCUK_YAZI;
  const alan = genislik(yazi);

  const yildizlar = '★ '.repeat(Math.floor(alan / 2)).trimEnd();
  const hosgeldin = `★  Welcome, Developer  ★`;
  const imza = `ytindir v${surum}  ·  developed by ${GELISTIRICI}`;

  console.log();
  console.log(pc.yellow(yildizlar));
  console.log();
  yazi.forEach((satir, i) => console.log(pc.bold(RENKLER[i % RENKLER.length](satir))));
  console.log();
  console.log(ortala(pc.bold(pc.yellow(hosgeldin)), hosgeldin.length, alan));
  console.log(ortala(pc.dim(imza), imza.length, alan));
  console.log();
  console.log(pc.yellow(yildizlar));
  console.log();
}
