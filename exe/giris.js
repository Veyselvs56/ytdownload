// .exe'nin giriş noktası. İki görevi var:
//   1) Normal açılış: programı başlatır.
//   2) yt-dlp için Node yerine geçmek: yt-dlp, YouTube'un oynatıcı kodunu çözmek
//      için bir JavaScript çalıştırıcısı ister. .exe'yi kullanan kişide Node
//      kurulu olmadığından yt-dlp bizi YTDOWNLOAD_JS=1 ile çağırır; biz de
//      `node --version` ve `node -` (kodu stdin'den çalıştır) gibi davranırız.
//      Bu kipte Node'un --permission kısıtı açıktır: dosya ve süreç erişimi yok.

import vm from 'node:vm';

if (process.env.YTDOWNLOAD_JS === '1') {
  if (process.argv.includes('--version')) {
    console.log(process.version);
  } else if (!process.permission) {
    console.error('--permission etkin değil, kod çalıştırılmadı');
    process.exitCode = 1;
  } else {
    const parcalar = [];
    process.stdin.on('data', (d) => parcalar.push(d));
    process.stdin.on('end', () => {
      vm.runInThisContext(Buffer.concat(parcalar).toString('utf8'), { filename: 'stdin' });
    });
  }
} else {
  process.title = 'ytdownload';
  import('../src/komutlar.js');
}
