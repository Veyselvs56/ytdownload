// Sadece `ytdownload` yazılınca açılan, soru sorarak ilerleyen mod.
//
// Ekranlar bir "geçmiş yığını" ile yönetilir: ileri gidilen her ekran yığına
// eklenir, "← Geri" seçilince yığından çıkılıp tam olarak önceki ekrana dönülür.
// Önceki cevaplar saklandığı için geri dönülen ekran eski seçimlerle açılır.
// O durumda gereksiz olan ekranlar (ör. mp3'te kalite) atlanır ve yığına girmez.

import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as p from '@clack/prompts';
import { settings } from '@clack/core';
import pc from 'picocolors';
import { bilgiAl, boyutTahmini, indir, klasoruCoz } from './indir.js';
import { listeLinkiMi, videoVeListeMi, sadeceListeMi, listeBilgisi, secimiCoz, playlistItemsMetni } from './liste.js';
import { altyaziTuru, dilAdi } from './altyazi.js';
import { boyut, uzunSure, kisimCoz, zamanYaz } from './bicim.js';
import { ayarOku, ayarYaz } from './ayarlar.js';
import { ciftTikMi } from './exe.js';
import { panodakiLink, linkleriAyir, klasordeGoster, klasorSec, klasorPenceresiVar } from './sistem.js';
import { t } from './dil.js';

// clack varsayılan olarak ESC'yi "iptal" sayıyor. Terminaller bazen kendiliğinden
// ESC gönderebiliyor (ve clack'te ESC iptalinden sonra menüler donabiliyor);
// bu yüzden ESC'yi devre dışı bırakıyoruz. Çıkmak için Ctrl+C kullanılır.
settings.aliases.delete('escape');

const GERI = Symbol('geri');
const geriSecenegi = () => ({ value: GERI, label: pc.dim(`← ${t('geri')}`) });

// Bir soruyu sorar; Ctrl+C gelirse aracı kapatır.
async function sor(soru) {
  const cevap = await soru();
  if (p.isCancel(cevap)) {
    p.cancel(t('cikildi'));
    process.exit(0);
  }
  return cevap;
}

// Yazı kutusu: boş bırakılıp Enter'a basılırsa GERI döner.
async function yaziSor({ message, placeholder, initialValue, dogrula }) {
  const cevap = await sor(() =>
    p.text({
      message: `${message} ${pc.dim(t('bosGeri'))}`,
      placeholder,
      initialValue,
      validate: (x) => (!x?.trim() ? undefined : dogrula?.(x.trim())),
    })
  );
  return cevap?.trim() ? cevap.trim() : GERI;
}

// Uzun süren bir işi dönen animasyonla yapar. Hata olursa mesajı gösterip null döner.
async function bekleyerek(mesaj, is, basariMetni) {
  const donen = p.spinner();
  donen.start(mesaj);
  try {
    const sonuc = await is();
    donen.stop(basariMetni(sonuc));
    return sonuc;
  } catch (hata) {
    donen.stop(pc.red(t('basarisiz', { is: mesaj })), 1);
    p.log.error(hata.message);
    return null;
  }
}

// Bir hatayı doğrulama mesajına çevirir (geçerliyse undefined).
const dogrulayici = (fn) => (x) => {
  try {
    fn(x);
  } catch (hata) {
    return hata.message;
  }
};

function listeBasligi(liste) {
  const ek = [t('videoSayisi', { n: liste.videolar.length }), liste.toplamSure && uzunSure(liste.toplamSure), liste.kanal];
  return `${pc.bold(liste.baslik)} ${pc.dim(`(${ek.filter(Boolean).join(' · ')})`)}`;
}

// Seçilen videoların kısa özetini yazar.
function secimOzeti(liste, siralar) {
  const secilenler = siralar.map((s) => liste.videolar[s - 1]);
  const sure = secilenler.reduce((top, v) => top + v.sure, 0);
  const genislik = String(liste.videolar.length).length;
  const satir = (v) => pc.dim(`  ${String(v.sira).padStart(genislik, '0')}. ${v.baslik}`);
  const gosterilecek =
    secilenler.length <= 6
      ? secilenler.map(satir)
      : [
          ...secilenler.slice(0, 3).map(satir),
          pc.dim(`  … ${t('dahaVideo', { n: secilenler.length - 5 })} …`),
          ...secilenler.slice(-2).map(satir),
        ];
  const baslik = pc.bold(t('secildi', { n: secilenler.length }));
  const ek = sure ? pc.dim(` · ${t('toplamSure', { sure: uzunSure(sure) })}`) : '';
  p.log.info(`${baslik}${ek}\n${gosterilecek.join('\n')}`);
}

const INDIRILENLER = path.join(os.homedir(), 'Downloads');

// Ana akışın ekran sırası. Alt ekranlar (ilk, aralik, tek, kisimYaz, altyaziSec,
// klasorYaz) bir seçimle açılır ve bittiğinde ana sıradaki sonraki ekrana geçer.
const SIRA = ['tur', 'kalite', 'kisim', 'altyazi', 'yeniler', 'klasor', 'onay'];

export async function etkilesimliMod() {
  p.intro(pc.bgRed(pc.white(' ytdownload ')) + pc.dim(`  ${t('cikmakIcin')}`));

  // d: cevaplar ve önbellek. gecmis: geri dönülecek ekranlar.
  // Son kullanılan biçim, kalite ve klasör hazır gelir. Çift tıklanan .exe'de
  // "bulunduğun klasör" anlamsız olduğu için varsayılan klasör İndirilenler'dir.
  const son = ayarOku().son ?? {};
  const varsayilan = ciftTikMi && existsSync(INDIRILENLER) ? INDIRILENLER : process.cwd();
  let d = {
    klasor: son.klasor && existsSync(son.klasor) ? son.klasor : varsayilan,
    mp3: son.mp3,
    kalite: son.kalite,
  };
  let kullanilanLink; // panodan bir kez önerilen link tekrar önerilmez
  let gecmis = [];
  let adim = 'link';

  // Bu ekran şu anki seçimlere göre gerekli mi?
  const gerekli = {
    kalite: () => !d.mp3,
    kisim: () => !d.playlist && !d.coklu,
    altyazi: () => !d.mp3 && (d.playlist || d.coklu || d.video?.altyazilar?.length > 0),
    yeniler: () => d.playlist,
  };

  const ileri = (yeni) => {
    gecmis.push(adim);
    adim = yeni;
  };
  const geri = () => {
    adim = gecmis.pop() ?? 'link';
  };
  // Ana sırada `nereden` sonraki ilk gerekli ekrana geç.
  const devam = (nereden) => {
    for (let i = SIRA.indexOf(nereden) + 1; i < SIRA.length; i++) {
      const ad = SIRA[i];
      if (!gerekli[ad] || gerekli[ad]()) return ileri(ad);
    }
  };
  const bastan = (tut = {}) => {
    d = { klasor: d.klasor, ...tut };
    gecmis = [];
    adim = 'link';
  };

  // Linkin bilgisini çeker (aynı link için tekrar çekmez) ve sonraki ekrana geçer.
  async function listeyeGec() {
    if (d.liste?.url !== d.url) {
      const liste = await bekleyerek(t('listeAliniyor'), () => listeBilgisi(d.url), listeBasligi);
      if (!liste) return;
      if (!liste.videolar.length) return p.log.warn(t('listeBos'));
      d.liste = { ...liste, url: d.url };
      d.siralar = undefined;
    }
    d.playlist = true;
    ileri('kapsam');
  }
  async function videoyaGec() {
    if (d.video?.url !== d.url) {
      const video = await bekleyerek(
        t('videoBilgisiAliniyor'),
        () => bilgiAl(d.url),
        (v) => {
          const altyazi = v.altyazilar.length ? ` · ${t('altyaziVar', { n: v.altyazilar.length })}` : '';
          return `${pc.bold(v.baslik)} ${pc.dim(`(${v.sure} · ${v.kanal}${altyazi})`)}`;
        }
      );
      if (!video) return;
      d.video = { ...video, url: d.url };
      d.altyazilar = [];
      d.kisim = undefined;
    }
    d.playlist = false;
    ileri('tur');
  }
  function secimiKaydet(siralar) {
    d.siralar = siralar;
    secimOzeti(d.liste, siralar);
    ileri('tur');
  }

  for (;;) {
    switch (adim) {
      // ── Link ────────────────────────────────────────────────────────────
      case 'link': {
        let hazir;
        if (!d.url && !d.coklu) {
          const pano = await panodakiLink();
          if (pano && pano !== kullanilanLink) {
            hazir = pano;
            p.log.info(t('panodanLink'));
          }
        }
        const girdi = await sor(() =>
          p.text({
            message: t('linkSor'),
            placeholder: 'https://www.youtube.com/watch?v=...',
            initialValue: d.coklu ? d.coklu.join(' ') : (d.url ?? hazir),
            validate: (x) => {
              const linkler = linkleriAyir(x, hazir);
              if (!linkler.length || linkler.some((l) => !/^https?:\/\//.test(l))) return t('gecerliLinkGir');
            },
          })
        );
        const linkler = linkleriAyir(girdi, hazir);
        kullanilanLink = linkler.at(-1);

        // Birden fazla link: her biri tek tek indirilir (liste linkleri tamamen).
        if (linkler.length > 1) {
          d.coklu = linkler;
          d.url = undefined;
          d.playlist = false;
          p.log.info(t('cokluLink', { n: d.coklu.length }));
          ileri('tur');
          break;
        }
        d.coklu = undefined;
        d.url = linkler[0];
        if (videoVeListeMi(d.url)) ileri('videoMuListe');
        else if (listeLinkiMi(d.url)) await listeyeGec();
        else await videoyaGec();
        break;
      }

      case 'videoMuListe': {
        const secim = await sor(() =>
          p.select({
            message: t('videoListedeSor'),
            options: [
              { value: 'video', label: t('sadeceBuVideo') },
              { value: 'liste', label: t('listedenSecerek') },
              geriSecenegi(),
            ],
            initialValue: d.playlist ? 'liste' : 'video',
          })
        );
        if (secim === GERI) geri();
        else if (secim === 'liste') await listeyeGec();
        else await videoyaGec();
        break;
      }

      // ── Oynatma listesi seçimi ──────────────────────────────────────────
      case 'kapsam': {
        const toplam = d.liste.videolar.length;
        const kapsam = await sor(() =>
          p.select({
            message: t('hangiVideolar'),
            options: [
              { value: 'hepsi', label: t('hepsiN', { n: toplam }) },
              { value: 'ilk', label: t('ilkTanesi'), hint: t('ornIlk') },
              { value: 'son', label: t('sonTanesi'), hint: t('ornSon') },
              { value: 'aralik', label: t('aralikNumara'), hint: t('ornAralik') },
              { value: 'tek', label: t('tekTekSec'), hint: t('boslukIsaretle') },
              geriSecenegi(),
            ],
            initialValue: d.kapsam ?? 'hepsi',
          })
        );
        if (kapsam === GERI) {
          geri();
          break;
        }
        d.kapsam = kapsam;
        if (kapsam === 'hepsi') {
          gecmis.push(adim);
          d.siralar = secimiCoz('hepsi', toplam);
          secimOzeti(d.liste, d.siralar);
          adim = 'tur';
        } else {
          ileri(kapsam);
        }
        break;
      }

      case 'ilk':
      case 'son': {
        const toplam = d.liste.videolar.length;
        const n = await yaziSor({
          message: t(adim === 'ilk' ? 'ilkKac' : 'sonKac'),
          placeholder: '10',
          initialValue: d[`${adim}Sayi`],
          dogrula: (x) => {
            const sayi = Number(x);
            if (!Number.isInteger(sayi) || sayi < 1) return t('pozitifSayi');
            if (sayi > toplam) return t('listedeNVideo', { n: toplam });
          },
        });
        if (n === GERI) {
          geri();
          break;
        }
        d[`${adim}Sayi`] = n;
        secimiKaydet(secimiCoz(`${adim} ${n}`, toplam));
        break;
      }

      case 'aralik': {
        const toplam = d.liste.videolar.length;
        const ifade = await yaziSor({
          message: t('hangiNumaralar', { toplam }),
          placeholder: t('ornAralikYer'),
          initialValue: d.aralikIfade,
          dogrula: dogrulayici((x) => secimiCoz(x, toplam)),
        });
        if (ifade === GERI) {
          geri();
          break;
        }
        d.aralikIfade = ifade;
        secimiKaydet(secimiCoz(ifade, toplam));
        break;
      }

      case 'tek': {
        const { videolar } = d.liste;
        const genislik = String(videolar.length).length;
        const secilen = await sor(() =>
          p.multiselect({
            message: `${t('videolariSec')} ${pc.dim(t('cokluSecimIpucu'))}`,
            options: videolar.map((v) => ({
              value: v.sira,
              label: `${String(v.sira).padStart(genislik, '0')}. ${v.baslik}`,
              hint: v.sure ? uzunSure(v.sure) : undefined,
            })),
            // Geri dönüldüyse önceki işaretler korunur.
            initialValues: d.siralar ?? [],
            cursorAt: d.siralar?.[0],
            required: false,
            maxItems: 12,
          })
        );
        if (!secilen.length) {
          geri();
          break;
        }
        secimiKaydet([...secilen].sort((a, b) => a - b));
        break;
      }

      // ── Biçim ve kalite ─────────────────────────────────────────────────
      case 'tur': {
        const tur = await sor(() =>
          p.select({
            message: t('neIndirelim'),
            options: [
              { value: 'video', label: t('videoMp4') },
              { value: 'mp3', label: t('sesMp3'), hint: t('kapakDahil') },
              geriSecenegi(),
            ],
            initialValue: d.mp3 ? 'mp3' : 'video',
          })
        );
        if (tur === GERI) {
          geri();
          break;
        }
        d.mp3 = tur === 'mp3';
        devam('tur');
        break;
      }

      case 'kalite': {
        const kalite = await sor(() =>
          p.select({
            message: t('kaliteSor'),
            options: [
              { value: 0, label: t('enIyisi'), hint: t('enIyisiIpucu') },
              { value: 1080, label: '1080p' },
              { value: 720, label: '720p' },
              { value: 480, label: '480p' },
              { value: 360, label: '360p', hint: t('enKucukDosya') },
              geriSecenegi(),
            ],
            initialValue: d.kalite ?? 0,
          })
        );
        if (kalite === GERI) {
          geri();
          break;
        }
        d.kalite = kalite;
        devam('kalite');
        break;
      }

      // ── Videonun tamamı mı, bir kısmı mı ────────────────────────────────
      case 'kisim': {
        const secim = await sor(() =>
          p.select({
            message: t('kisimSor'),
            options: [
              { value: 'tam', label: t('tamami'), hint: d.video?.sure },
              { value: 'kisim', label: t('birKismi'), hint: t('ornKisim') },
              geriSecenegi(),
            ],
            initialValue: d.kisim ? 'kisim' : 'tam',
          })
        );
        if (secim === GERI) geri();
        else if (secim === 'kisim') ileri('kisimYaz');
        else {
          d.kisim = undefined;
          devam('kisim');
        }
        break;
      }

      case 'kisimYaz': {
        const sure = d.video?.saniye;
        const metin = await yaziSor({
          message: t('kisimYazSor', { sure: sure ? zamanYaz(sure) : '?' }),
          placeholder: '1:30-2:45',
          initialValue: d.kisim?.metin,
          dogrula: dogrulayici((x) => kisimCoz(x, sure)),
        });
        if (metin === GERI) {
          geri();
          break;
        }
        d.kisim = kisimCoz(metin, sure);
        devam('kisim');
        break;
      }

      // ── Altyazı ─────────────────────────────────────────────────────────
      case 'altyazi': {
        // Liste ya da çoklu linkte her videonun altyazısı farklı olabilir;
        // bu yüzden genel dil seçenekleri sunuyoruz (yoksa otomatik çeviri alınır).
        if (d.playlist || d.coklu) {
          const secim = await sor(() =>
            p.select({
              message: t('altyaziSor'),
              options: [
                { value: '', label: t('altyaziIstemiyorum') },
                { value: 'tr', label: dilAdi('tr') },
                { value: 'en', label: dilAdi('en') },
                { value: 'tr,en', label: `${dilAdi('tr')} + ${dilAdi('en')}` },
                geriSecenegi(),
              ],
              initialValue: (d.altyazilar ?? []).join(','),
            })
          );
          if (secim === GERI) {
            geri();
            break;
          }
          d.altyazilar = secim ? secim.split(',') : [];
          devam('altyazi');
          break;
        }

        const mevcut = d.video.altyazilar;
        const secim = await sor(() =>
          p.select({
            message: t('altyaziSor'),
            options: [
              { value: 'yok', label: t('altyaziIstemiyorum') },
              {
                value: 'sec',
                label: t('altyaziSec'),
                hint: mevcut
                  .slice(0, 4)
                  .map((a) => a.ad)
                  .join(', ') + (mevcut.length > 4 ? ` +${mevcut.length - 4}` : ''),
              },
              geriSecenegi(),
            ],
            initialValue: d.altyazilar?.length ? 'sec' : 'yok',
          })
        );
        if (secim === GERI) geri();
        else if (secim === 'sec') ileri('altyaziSec');
        else {
          d.altyazilar = [];
          devam('altyazi');
        }
        break;
      }

      case 'altyaziSec': {
        const secilen = await sor(() =>
          p.multiselect({
            message: `${t('altyaziDilleriSec')} ${pc.dim(t('cokluSecimIpucu'))}`,
            options: d.video.altyazilar.map((a) => ({
              value: a.kod,
              label: a.ad,
              hint: `${a.kod} · ${altyaziTuru(a.tur)}`,
            })),
            initialValues: d.altyazilar ?? [],
            required: false,
            maxItems: 12,
          })
        );
        if (!secilen.length) {
          geri();
          break;
        }
        d.altyazilar = secilen;
        devam('altyazi');
        break;
      }

      // ── Sadece yeni videolar (listede) ──────────────────────────────────
      case 'yeniler': {
        const secim = await sor(() =>
          p.select({
            message: t('yenilerSor'),
            options: [
              { value: false, label: t('hepsiniIndir') },
              { value: true, label: t('sadeceYeniler'), hint: t('sadeceYenilerIpucu') },
              geriSecenegi(),
            ],
            initialValue: Boolean(d.yeniler),
          })
        );
        if (secim === GERI) {
          geri();
          break;
        }
        d.yeniler = secim;
        devam('yeniler');
        break;
      }

      // ── Klasör ──────────────────────────────────────────────────────────
      case 'klasor': {
        const secenekler = [
          { value: process.cwd(), label: t('bulundugunKlasor'), hint: process.cwd() },
          { value: INDIRILENLER, label: t('indirilenler'), hint: INDIRILENLER },
        ];
        // Program İndirilenler'den açıldıysa ya da çift tıklandıysa ilk seçenek gereksiz.
        if (process.cwd() === INDIRILENLER || ciftTikMi) secenekler.shift();
        if (!secenekler.some((s) => s.value === d.klasor)) {
          secenekler.push({ value: d.klasor, label: t('sonYazdigin'), hint: d.klasor });
        }
        secenekler.push({ value: 'yaz', label: t(klasorPenceresiVar ? 'baskaKlasorSec' : 'baskaKlasor') }, geriSecenegi());

        const klasor = await sor(() =>
          p.select({ message: t('nereyeKaydet'), options: secenekler, initialValue: d.klasor })
        );
        if (klasor === GERI) geri();
        else if (klasor === 'yaz' && klasorPenceresiVar) {
          // Windows'ta yol yazdırmak yerine klasör seçme penceresini aç.
          p.log.info(t('pencereAcildi'));
          const secilen = await klasorSec(d.klasor, t('nereyeKaydet'));
          if (secilen) {
            d.klasor = secilen;
            devam('klasor');
          } // iptal edilirse aynı ekran yeniden gelir
        } else if (klasor === 'yaz') ileri('klasorYaz');
        else {
          d.klasor = klasor;
          devam('klasor');
        }
        break;
      }

      case 'klasorYaz': {
        const yol = await yaziSor({
          message: t('klasorYolu'),
          placeholder: t('klasorOrnek'),
          dogrula: dogrulayici(klasoruCoz),
        });
        if (yol === GERI) {
          geri();
          break;
        }
        d.klasor = klasoruCoz(yol);
        devam('klasor');
        break;
      }

      // ── Son onay ve indirme ─────────────────────────────────────────────
      case 'onay': {
        // Tek videoda tahmini boyut (aynı ayarlar için tekrar hesaplamaz).
        const anahtar = `${d.url}|${d.mp3}|${d.kalite}|${d.kisim?.metin}`;
        if (!d.playlist && !d.coklu && d.boyut?.anahtar !== anahtar) {
          const tahmin = await bekleyerek(
            t('boyutHesaplaniyor'),
            () => boyutTahmini(d.url, d),
            ({ bayt, yukseklik }) =>
              bayt
                ? `${t('tahminiBoyut')}: ${pc.bold(`~${boyut(bayt)}`)}${!d.mp3 && yukseklik ? pc.dim(` · ${yukseklik}p`) : ''}`
                : t('boyutBilinmiyor')
          );
          d.boyut = { anahtar, ...tahmin };
        }

        const ozet = [
          d.coklu
            ? t('linkSayisi', { n: d.coklu.length })
            : t('videoSayisi', { n: d.playlist ? d.siralar.length : 1 }),
          d.mp3 ? 'mp3' : `mp4 · ${d.kalite ? `${d.kalite}p` : t('enIyiKalite')}`,
          d.kisim && `✂ ${d.kisim.metin}`,
          d.altyazilar?.length && `${t('altyazi')}: ${d.altyazilar.join(', ')}`,
          d.yeniler && t('sadeceYenilerKisa'),
        ].filter(Boolean);
        const karar = await sor(() =>
          p.select({
            message: `${ozet.join(' · ')} → ${d.klasor}`,
            options: [
              { value: 'basla', label: pc.green(`▶ ${t('indirmeyiBaslat')}`) },
              geriSecenegi(),
              { value: 'bastan', label: pc.dim(`↺ ${t('bastanBasla')}`) },
            ],
          })
        );
        if (karar === GERI) geri();
        else if (karar === 'bastan') bastan();
        else ileri('indir');
        break;
      }

      case 'indir': {
        p.log.step(t('indirmeBasliyor'));
        try {
          ayarYaz('son', { mp3: d.mp3, kalite: d.kalite, klasor: d.klasor === process.cwd() ? undefined : d.klasor });
        } catch {} // ayar yazılamaması indirmeyi bozmasın
        try {
          const sonuc = await hepsiniIndir(d);
          if (sonuc.atlanan) p.log.info(t('atlandi', { n: sonuc.atlanan }));
          if (sonuc.hatalar.length && (d.playlist || d.coklu)) p.log.warn(t('indirilemedi', { n: sonuc.hatalar.length }));
          if (!sonuc.dosyalar.length && sonuc.atlanan) p.log.success(pc.green(t('yeniYok')));
          else p.log.success(pc.green(t('bitti', { n: sonuc.dosyalar.length, boyut: boyut(sonuc.toplamBayt) })));
          d.sonDosya = sonuc.dosyalar.at(-1);
          adim = 'sonra';
        } catch (hata) {
          p.log.error(hata.message);
          const secim = await sor(() =>
            p.select({
              message: t('neYapalim'),
              options: [
                { value: 'tekrar', label: t('tekrarDene') },
                { value: 'geri', label: `← ${t('ayarlariDegistir')}` },
                { value: 'bastan', label: `↺ ${t('baskaLink')}` },
                { value: 'cik', label: t('cik') },
              ],
            })
          );
          if (secim === 'geri') geri();
          else if (secim === 'bastan') bastan();
          else if (secim === 'cik') return p.outro(t('gorusuruz'));
          // tekrar: adim aynı kalır
        }
        break;
      }

      case 'sonra': {
        const secenekler = [{ value: 'yeni', label: t('yeniLinkIndir') }];
        if (d.sonDosya) secenekler.unshift({ value: 'ac', label: t('klasoruAc') });
        if (d.playlist) secenekler.push({ value: 'ayniListe', label: t('ayniListedenBaska') });
        secenekler.push({ value: 'cik', label: t('cik') });
        const secim = await sor(() => p.select({ message: t('baskaBirSey'), options: secenekler, initialValue: d.acildi ? 'yeni' : undefined }));
        if (secim === 'ac') {
          klasordeGoster(d.sonDosya);
          d.acildi = true;
          break;
        }
        if (secim === 'cik') return p.outro(pc.green(t('gorusuruz')));
        const tercihler = { mp3: d.mp3, kalite: d.kalite, altyazilar: d.playlist || d.coklu ? d.altyazilar : [] };
        if (secim === 'ayniListe') {
          bastan({ ...tercihler, url: d.url, liste: d.liste, playlist: true, yeniler: d.yeniler });
          gecmis = ['link'];
          adim = 'kapsam';
        } else {
          bastan(tercihler);
        }
        break;
      }
    }
  }
}

// Seçimlere göre indirir: tek video, liste ya da birden fazla link.
async function hepsiniIndir(d) {
  const ortak = {
    mp3: d.mp3,
    kalite: d.kalite,
    klasor: d.klasor,
    altyazilar: d.altyazilar ?? [],
    kisim: d.kisim,
  };

  if (!d.coklu) {
    return indir(d.url, {
      ...ortak,
      playlist: d.playlist,
      yeniler: d.playlist && d.yeniler,
      secim: d.playlist ? playlistItemsMetni(d.siralar) : undefined,
      adet: d.playlist ? d.siralar.length : undefined,
    });
  }

  // Birden fazla link: sırayla indir, birinin hatası diğerlerini durdurmasın.
  const toplam = { dosyalar: [], hatalar: [], toplamBayt: 0, atlanan: 0 };
  for (const [i, url] of d.coklu.entries()) {
    p.log.step(`[${i + 1}/${d.coklu.length}] ${url}`);
    try {
      const sonuc = await indir(url, { ...ortak, kisim: undefined, playlist: sadeceListeMi(url) });
      toplam.dosyalar.push(...sonuc.dosyalar);
      toplam.hatalar.push(...sonuc.hatalar);
      toplam.toplamBayt += sonuc.toplamBayt;
    } catch (hata) {
      p.log.error(hata.message);
      toplam.hatalar.push(hata.message);
    }
  }
  if (!toplam.dosyalar.length) throw new Error(t('hicbirLinkInmedi'));
  return toplam;
}
