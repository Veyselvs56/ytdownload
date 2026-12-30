// Birim testleri: internet gerektirmeyen saf fonksiyonlar.
// Çalıştırmak için: npm test

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.YTDOWNLOAD_LANG = 'tr';

const { secimiCoz, playlistItemsMetni, listeLinkiMi, videoVeListeMi, sadeceListeMi } = await import('../src/liste.js');
const { kaliteCoz, klasoruCoz, argumanlariHazirla } = await import('../src/indir.js');
const { sadelestir, hatalariBirlestir } = await import('../src/hatalar.js');
const { zamanCoz, kisimCoz, uzunSure, boyut, kalanSure } = await import('../src/bicim.js');
const { altyaziSecenekleri, altyaziDilleriCoz } = await import('../src/altyazi.js');
const { srtKes } = await import('../src/altyazikes.js');
const { METINLER, dilBelirle, t } = await import('../src/dil.js');

describe('oynatma listesi seçimi', () => {
  test('hepsi / ilk / son', () => {
    assert.deepEqual(secimiCoz('hepsi', 3), [1, 2, 3]);
    assert.deepEqual(secimiCoz('', 2), [1, 2]);
    assert.deepEqual(secimiCoz('ilk 2', 5), [1, 2]);
    assert.deepEqual(secimiCoz('son 2', 5), [4, 5]);
    assert.deepEqual(secimiCoz('first 2', 5), [1, 2]);
    assert.deepEqual(secimiCoz('last 1', 5), [5]);
  });

  test('büyük harf ve Türkçe İ/I', () => {
    assert.deepEqual(secimiCoz('ILK 2', 5), [1, 2]);
    assert.deepEqual(secimiCoz('İlk 2', 5), [1, 2]);
    assert.deepEqual(secimiCoz('SON 1', 5), [5]);
  });

  test('aralık ve numaralar', () => {
    assert.deepEqual(secimiCoz('2-4', 9), [2, 3, 4]);
    assert.deepEqual(secimiCoz('4-2', 9), [2, 3, 4]);
    assert.deepEqual(secimiCoz('1,3,7-9', 9), [1, 3, 7, 8, 9]);
    assert.deepEqual(secimiCoz('3, 1 ,3', 9), [1, 3]);
  });

  test('listeden büyük ilk/son kırpılır', () => {
    assert.deepEqual(secimiCoz('ilk 99', 3), [1, 2, 3]);
  });

  test('hatalı girişler', () => {
    assert.throws(() => secimiCoz('0-3', 9), /dışarıda/);
    assert.throws(() => secimiCoz('8-12', 9), /dışarıda/);
    assert.throws(() => secimiCoz('abc', 9), /anlaşılamadı/);
    assert.throws(() => secimiCoz('ilk 0', 9));
  });

  test('yt-dlp --playlist-items biçimi', () => {
    assert.equal(playlistItemsMetni([1, 2, 3, 7, 9, 10]), '1-3,7,9-10');
    assert.equal(playlistItemsMetni([5]), '5');
    assert.equal(playlistItemsMetni([]), '');
  });
});

describe('link türleri', () => {
  test('liste ve kanal linkleri', () => {
    assert.ok(listeLinkiMi('https://www.youtube.com/playlist?list=PL123'));
    assert.ok(listeLinkiMi('https://www.youtube.com/@kanal'));
    assert.ok(listeLinkiMi('https://www.youtube.com/@kanal/videos'));
    assert.ok(listeLinkiMi('https://www.youtube.com/channel/UCabc'));
    assert.ok(!listeLinkiMi('https://www.youtube.com/watch?v=abc'));
    assert.ok(!listeLinkiMi('https://www.youtube.com/shorts/abc'));
    assert.ok(!listeLinkiMi('link değil'));
  });

  test('listedeki video', () => {
    assert.ok(videoVeListeMi('https://www.youtube.com/watch?v=a&list=PL1'));
    assert.ok(videoVeListeMi('https://youtu.be/a?list=PL1'));
    assert.ok(!videoVeListeMi('https://www.youtube.com/playlist?list=PL1'));
    assert.ok(sadeceListeMi('https://www.youtube.com/playlist?list=PL1'));
    assert.ok(!sadeceListeMi('https://www.youtube.com/watch?v=a&list=PL1'));
  });
});

describe('doğrulamalar', () => {
  test('kalite', () => {
    assert.equal(kaliteCoz(undefined), 0);
    assert.equal(kaliteCoz('1080'), 1080);
    assert.equal(kaliteCoz('720p'), 720);
    assert.throws(() => kaliteCoz('abc'), /Geçersiz kalite/);
    assert.throws(() => kaliteCoz('99'));
  });

  test('klasör', () => {
    assert.equal(klasoruCoz('~/Videolar'), path.join(os.homedir(), 'Videolar'));
    assert.equal(klasoruCoz('"' + os.tmpdir() + '"'), path.resolve(os.tmpdir()));
    assert.equal(klasoruCoz(''), path.resolve('.'));
    assert.throws(() => klasoruCoz('package.json'), /klasör değil/);
  });

  test('zaman ve kısım', () => {
    assert.equal(zamanCoz('1:30'), 90);
    assert.equal(zamanCoz('1:02:03'), 3723);
    assert.equal(zamanCoz('45'), 45);
    assert.ok(Number.isNaN(zamanCoz('1:x')));
    const k = kisimCoz('1:30-2:45', 600);
    assert.equal(k.bas, 90);
    assert.equal(k.bit, 165);
    assert.equal(k.ytdlp, '*90-165');
    assert.equal(k.dosyaEki, ' [1.30-2.45]');
    assert.equal(kisimCoz('0:10-99:00', 60).bit, 60); // videonun sonuna kırpılır
    assert.throws(() => kisimCoz('2:00-1:00'), /sonra/);
    assert.throws(() => kisimCoz('5:00-6:00', 60), /dışında/);
    assert.throws(() => kisimCoz('bozuk'), /Biçim/);
  });

  test('altyazı dilleri', () => {
    assert.deepEqual(altyaziDilleriCoz('tr, en'), ['tr', 'en']);
    assert.deepEqual(altyaziDilleriCoz('en-orig'), ['en-orig']);
    assert.deepEqual(altyaziDilleriCoz(undefined), []);
    assert.throws(() => altyaziDilleriCoz('tr,!!'), /Geçersiz altyazı/);
  });
});

describe('altyazı seçenekleri', () => {
  test('elle eklenen, otomatik orijinal ve çeviri', () => {
    const bilgi = {
      subtitles: { de: [{}], live_chat: [{}] },
      automatic_captions: { 'en-orig': [{}], en: [{}], tr: [{}], fr: [{}] },
    };
    const s = altyaziSecenekleri(bilgi);
    assert.deepEqual(
      s.map((x) => [x.kod, x.tur]),
      [
        ['de', 'elle'],
        ['en-orig', 'otomatik'],
        ['tr', 'ceviri'],
      ]
    );
  });

  test('altyazı yoksa boş liste', () => {
    assert.deepEqual(altyaziSecenekleri({}), []);
  });
});

describe('altyazı kesme', () => {
  test('aralık alınır, zaman sıfırdan başlar', () => {
    const srt =
      '1\n00:00:01,000 --> 00:00:02,000\nönce\n\n2\n00:01:29,000 --> 00:01:31,500\nsınırda\n\n' +
      '3\n00:01:40,000 --> 00:01:42,000\n\n2024\niki satır\n\n4\n00:03:00,000 --> 00:03:01,000\nsonra\n';
    assert.equal(
      srtKes(srt, 90, 165),
      '1\n00:00:00,000 --> 00:00:01,500\nsınırda\n\n2\n00:00:10,000 --> 00:00:12,000\n2024\niki satır\n'
    );
    assert.equal(srtKes(srt, 300, 310), '');
  });
});

describe('yt-dlp argümanları', () => {
  test('mp3: kapak ve bilgi gömülür, altyazı eklenmez', () => {
    const a = argumanlariHazirla('URL', { mp3: true, altyazilar: ['tr'] });
    assert.ok(a.includes('--embed-thumbnail'));
    assert.ok(a.includes('--embed-metadata'));
    assert.ok(!a.includes('--write-subs'));
  });

  test('video: altyazı, kısım, arşiv', () => {
    const a = argumanlariHazirla('URL', {
      altyazilar: ['tr', 'en'],
      kisim: kisimCoz('0:10-0:20'),
      yeniler: true,
      kapaksiz: true,
    });
    assert.equal(a[a.indexOf('--sub-langs') + 1], 'tr,en');
    assert.ok(a.includes('--embed-subs'));
    assert.equal(a[a.indexOf('--download-sections') + 1], '*10-20');
    assert.ok(a.includes('--no-embed-chapters'));
    assert.ok(a.includes('--download-archive'));
    assert.ok(!a.includes('--embed-thumbnail'));
    assert.equal(a.at(-1), 'URL');
  });

  test('liste: seçim ve hatalara rağmen devam', () => {
    const a = argumanlariHazirla('URL', { playlist: true, secim: '1-3' });
    assert.equal(a[a.indexOf('--playlist-items') + 1], '1-3');
    assert.ok(a.includes('--ignore-errors'));
  });
});

describe('hata mesajları', () => {
  const bot = 'ERROR: [youtube] ID: Sign in to confirm you’re not a bot. Use --cookies';
  test('bilinen hatalar sadeleşir', () => {
    assert.match(sadelestir(bot.replace('ID', 'abcdefghijk')), /bot kontrolü.*\(abcdefghijk\)$/);
    assert.equal(sadelestir('ERROR: [youtube:tab] PLx: YouTube said: The playlist does not exist.'), t('hListeYok'));
  });

  test('aynı sebep tek satırda toplanır', () => {
    const m = hatalariBirlestir(['aaaaaaaaaaa', 'bbbbbbbbbbb'].map((id) => bot.replace('ID', id)));
    assert.match(m, /\(2 video\)$/);
    assert.ok(!m.includes('\n'));
  });
});

describe('biçimleme', () => {
  test('boyut ve süre', () => {
    assert.equal(boyut(0), '?');
    assert.equal(boyut(1536 * 1024), '1.5 MB');
    assert.equal(kalanSure(75), '01:15');
    assert.equal(uzunSure(3725), '1 sa 2 dk');
  });
});

describe('dil', () => {
  test('kodda kullanılan her metin iki dilde de var', () => {
    const src = new URL('../src/', import.meta.url);
    const kaynak = readdirSync(src)
      .filter((f) => f.endsWith('.js'))
      .map((f) => readFileSync(new URL(f, src), 'utf8'))
      .join('\n')
      // açıklama satırlarındaki örnekleri sayma
      .replace(/^\s*\/\/.*$/gm, '');
    const anahtarlar = new Set([...kaynak.matchAll(/\bt\(\s*'([A-Za-z0-9]+)'/g)].map((m) => m[1]));
    // Üçlü ifadelerde ve tablolarda geçen anahtarlar: 'xxx' biçimindeki tüm dizgiler
    for (const m of kaynak.matchAll(/'([a-z][A-Za-z0-9]+)'/g)) {
      if (m[1] in METINLER.tr || m[1] in METINLER.en) anahtarlar.add(m[1]);
    }
    const eksik = [];
    for (const k of anahtarlar) {
      for (const d of ['tr', 'en']) if (!(k in METINLER[d])) eksik.push(`${d}.${k}`);
    }
    assert.deepEqual(eksik, []);
  });

  test('iki sözlükte aynı anahtarlar var', () => {
    const tr = Object.keys(METINLER.tr).sort();
    const en = Object.keys(METINLER.en).sort();
    assert.deepEqual(
      tr.filter((k) => !en.includes(k)),
      []
    );
    assert.deepEqual(
      en.filter((k) => !tr.includes(k)),
      []
    );
  });

  test('--lang ve --dil önceliklidir', () => {
    assert.equal(dilBelirle(['node', 'x', '--lang', 'en']), 'en');
    assert.equal(dilBelirle(['node', 'x', '--dil=tr']), 'tr');
    assert.equal(dilBelirle(['node', 'x', '--lang', 'xx']), 'en');
    dilBelirle(['node', 'x', '--dil', 'tr']);
  });

  test('İngilizce çoğul', () => {
    dilBelirle(['--lang', 'en']);
    assert.equal(t('videoSayisi', { n: 1 }), '1 video');
    assert.equal(t('videoSayisi', { n: 3 }), '3 videos');
    dilBelirle(['--dil', 'tr']);
  });
});

describe('kopyalanan link', () => {
  test('sadece tek bir YouTube linki kabul edilir', async () => {
    const { youtubeLinki, linkleriAyir } = await import('../src/sistem.js');
    const a = 'https://youtu.be/aaaaaaaaaaa';
    const b = 'https://www.youtube.com/watch?v=bbbbbbbbbbb';
    assert.equal(youtubeLinki(` ${a}\n`), a);
    assert.equal(youtubeLinki('gizli şifre'), undefined);
    assert.equal(youtubeLinki('https://ornek.com/x'), undefined);
    assert.equal(youtubeLinki('https://youtube.com.kotu.com/x'), undefined);
    assert.equal(youtubeLinki(`${a} ve not`), undefined);
    // Hazır linkin üstüne yapıştırılırsa sonraki geçerli
    assert.deepEqual(linkleriAyir(a + b, a), [b]);
    assert.deepEqual(linkleriAyir(a + a, a), [a]);
    assert.deepEqual(linkleriAyir(a, a), [a]);
    assert.deepEqual(linkleriAyir(`${a} ${b}`, a), [a, b]);
  });
});
