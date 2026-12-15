// Sadece `ytindir` yazılınca açılan, soru sorarak ilerleyen mod.

import * as p from '@clack/prompts';
import pc from 'picocolors';
import { bilgiAl, indir } from './indir.js';

function iptalKontrol(deger) {
  if (p.isCancel(deger)) {
    p.cancel('İptal edildi.');
    process.exit(0);
  }
  return deger;
}

export async function etkilesimliMod() {
  p.intro(pc.bgRed(pc.white(' ytindir ')));

  const url = iptalKontrol(
    await p.text({
      message: 'YouTube linkini yapıştır:',
      placeholder: 'https://www.youtube.com/watch?v=...',
      validate: (d) => (/^https?:\/\//.test(d?.trim() ?? '') ? undefined : 'Geçerli bir link gir.'),
    })
  ).trim();

  const donen = p.spinner();
  donen.start('Video bilgisi alınıyor');
  try {
    const bilgi = await bilgiAl(url);
    donen.stop(`${pc.bold(bilgi.baslik)} ${pc.dim(`(${bilgi.sure} · ${bilgi.kanal})`)}`);
  } catch {
    donen.stop(pc.yellow('Bilgi alınamadı, yine de indirmeyi deneyeceğim.'));
  }

  const tur = iptalKontrol(
    await p.select({
      message: 'Ne indirelim?',
      options: [
        { value: 'video', label: 'Video (mp4)' },
        { value: 'mp3', label: 'Sadece ses (mp3)' },
      ],
    })
  );

  let kalite;
  if (tur === 'video') {
    kalite = iptalKontrol(
      await p.select({
        message: 'Kalite:',
        options: [
          { value: 0, label: 'En iyisi' },
          { value: 1080, label: '1080p' },
          { value: 720, label: '720p' },
          { value: 480, label: '480p' },
          { value: 360, label: '360p' },
        ],
      })
    );
  }

  const playlist = url.includes('list=')
    ? iptalKontrol(await p.confirm({ message: 'Bu link bir oynatma listesi. Tamamını indireyim mi?', initialValue: false }))
    : false;

  const klasor = iptalKontrol(
    await p.text({ message: 'Nereye kaydedeyim?', initialValue: process.cwd() })
  );

  p.log.step('İndirme başlıyor');
  const dosyalar = await indir(url, { mp3: tur === 'mp3', kalite, klasor, playlist });
  p.outro(pc.green(`Bitti! ${dosyalar.length} dosya indirildi.`));
}
