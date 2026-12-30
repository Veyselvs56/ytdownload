// Dil desteği (Türkçe / İngilizce).
//
// Dil şu sırayla belirlenir:
//   1) komut satırında --dil / --lang
//   2) YTDOWNLOAD_LANG ortam değişkeni
//   3) `ytdownload dil en` ile kaydedilmiş tercih (~/.ytdownload/ayarlar.json)
//   4) bilgisayarın dili (Türkçe ise Türkçe, değilse İngilizce)
//
// Metinlerde {ad} biçimindeki yerler t('anahtar', { ad: ... }) ile doldurulur.
// Tekil/çoğul gibi durumlar için metin yerine fonksiyon da yazılabilir.

import { ayarOku } from './ayarlar.js';

export const DILLER = ['tr', 'en'];
let gecerli;

function sistemDili() {
  const yerel = Intl.DateTimeFormat().resolvedOptions().locale || process.env.LANG || '';
  return yerel.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export function dilBelirle(argv = process.argv) {
  let kod;
  const i = argv.findIndex((a) => a === '--dil' || a === '--lang');
  if (i >= 0) kod = argv[i + 1];
  const esittir = argv.find((a) => /^--(dil|lang)=/.test(a));
  if (esittir) kod = esittir.split('=')[1];
  kod = String(kod || process.env.YTDOWNLOAD_LANG || ayarOku().dil || sistemDili()).toLowerCase();
  gecerli = DILLER.includes(kod) ? kod : 'en';
  return gecerli;
}

export function aktifDil() {
  return gecerli ?? dilBelirle();
}

export function t(anahtar, degerler = {}) {
  const metin = METINLER[aktifDil()]?.[anahtar] ?? METINLER.tr[anahtar] ?? anahtar;
  if (typeof metin === 'function') return metin(degerler);
  return metin.replace(/\{(\w+)\}/g, (_, k) => degerler[k] ?? '');
}

export const METINLER = {
  tr: {
    // ── Genel ──
    aciklama: 'Terminalden YouTube videosu ve müziği indirmek için basit bir komut satırı aracı (yt-dlp tabanlı).',
    geri: 'Geri',
    cik: 'Çık',
    cikildi: 'Çıkıldı.',
    cikmakIcin: 'Ctrl+C: çık',
    gorusuruz: 'Görüşürüz!',
    bosGeri: '(boş bırak + Enter: geri)',
    basarisiz: '{is} başarısız',
    videoSayisi: ({ n }) => `${n} video`,
    linkSayisi: ({ n }) => `${n} link`,
    toplamSure: 'toplam {sure}',
    kalan: 'kalan',

    // ── yt-dlp kurulumu ──
    ilkCalistirma: 'İlk çalıştırma: yt-dlp indiriliyor (bir kereye mahsus)...',
    ytdlpHazir: 'yt-dlp hazır ve doğrulandı.',
    ytdlpGuncelleniyor: 'yt-dlp güncelleniyor (haftada bir yapılır)...',
    zatenGuncel: '✔ zaten güncel',
    guncellendi: '✔ güncellendi',
    guncellenemedi: '(güncellenemedi, eski sürümle devam)',
    ytdlpInternetYok: 'yt-dlp indirilemedi: internet bağlantını kontrol edip tekrar dene.',
    ytdlpGithubHata: 'yt-dlp indirilemedi (GitHub {kod} döndü). Biraz sonra tekrar dene.',
    ozetYok: '{ad} için özet (checksum) bulunamadı.',
    baglantiKoptu: 'yt-dlp indirilirken bağlantı koptu. Tekrar dene.',
    dogrulamaBasarisiz: 'Doğrulama başarısız: indirilen dosyanın özeti tutmuyor.',
    ffmpegYok: "ffmpeg bulunamadı. Şu komutla onar: npm rebuild -g ffmpeg-static  (ya da ytdownload'u yeniden kur)",
    ytdlpKapandi: 'yt-dlp {kod} koduyla kapandı',
    bilinmeyenTarayici: 'Bilinmeyen tarayıcı: {ad}. Seçenekler: {liste}',
    henuzIndirilmedi: 'henüz indirilmedi',
    konum: 'konum',
    dilEtiket: 'dil',

    // ── yt-dlp hataları ──
    hBot: 'YouTube bot kontrolü istedi (kısa sürede çok istek gitmiş olabilir). Birkaç dakika bekleyip tekrar dene ya da giriş yaptığın tarayıcıyı kullan: --tarayici firefox',
    hYas: 'Video yaş sınırlı. Giriş yaptığın tarayıcıyı kullan: --tarayici firefox',
    hGizli: 'Video gizli.',
    hUye: 'Video sadece kanal üyelerine açık.',
    hListeYok: 'Oynatma listesi bulunamadı ya da gizli.',
    hVideoYok: 'Video bulunamadı ya da kaldırılmış.',
    hUlke: 'Video bu ülkede yasaklı.',
    hYayinlanmadi: 'Video henüz yayınlanmadı.',
    hLink: 'Bu link desteklenmiyor. YouTube linki olduğundan emin ol.',
    hCerez: 'Tarayıcı çerezleri okunamadı. Tarayıcıyı tamamen kapatıp tekrar dene ya da --tarayici firefox kullan.',
    h403: "YouTube erişimi reddetti (403). `ytdownload guncelle` ile yt-dlp'yi güncelleyip tekrar dene.",
    hBaglanti: 'Bağlantı hatası. İnternetini kontrol edip tekrar dene.',

    // ── Doğrulamalar ──
    klasorDegil: '"{yol}" bir klasör değil, dosya.',
    gecersizKalite: 'Geçersiz kalite: "{deger}". Örnek: 2160, 1440, 1080, 720, 480, 360',
    kisimBicim: 'Biçim: başlangıç-bitiş, örn. 1:30-2:45 ya da 0:10-1:05:00',
    kisimSira: 'Bitiş, başlangıçtan sonra olmalı.',
    kisimDisinda: 'Başlangıç videonun dışında (video {sure} uzunluğunda).',
    altyaziGecersiz: 'Geçersiz altyazı dili: "{d}". Örnek: tr, en, de (mevcut olanlar için: ytdownload altyazilar LINK)',
    tekSecimKullan: '--ilk, --son ve --sec seçeneklerinden sadece birini kullan.',
    kesListeOlmaz: '--kes sadece tek video için kullanılabilir, oynatma listesinde değil.',
    kesTekLink: '--kes ile sadece bir link verilebilir.',
    dosyaOkunamadi: 'Dosya okunamadı: {dosya}',
    bilinmeyenDil: 'Bilinmeyen dil: {kod}. Seçenekler: {liste}',

    // ── Oynatma listesi ──
    listeDegil: 'Bu link bir oynatma listesi değil. Tek video için --playlist / --ilk / --son / --sec kullanma.',
    listedeVideoYok: 'Listede video yok.',
    listeBos: 'Bu oynatma listesi boş ya da gizli.',
    enAzBir: 'En az 1 video seçmelisin.',
    secimAnlasilamadi: '"{parca}" anlaşılamadı. Örnek: 1-10, son 5, 3,7,12-15',
    secimAralikDisi: 'Liste 1 ile {toplam} arasında; "{parca}" dışarıda kalıyor.',
    basliksiz: '(başlıksız)',
    oynatmaListesi: 'Oynatma listesi',
    listeAliniyor: 'Oynatma listesi alınıyor',
    indirilecek: ({ n }) => `${n} video indirilecek`,
    secildi: ({ n }) => `${n} video seçildi`,
    dahaVideo: ({ n }) => `${n} video daha`,

    // ── İndirme ──
    durduruldu: 'İndirme durduruldu. Aynı komutu tekrar çalıştırırsan kaldığı yerden devam eder.',
    kisimBekle: 'bu kısım indirilip kesiliyor, birkaç dakika sürebilir. Bitene kadar klasörde .part dosyası görünmesi normal.',
    altyaziKesilemedi: 'Altyazı bu kısma göre kesilemedi; zamanı kaymış olabilir.',
    etiketSes: 'ses',
    etiketGoruntu: 'görüntü',
    mp3eDonusturuluyor: "mp3'e dönüştürülüyor, kapak ekleniyor...",
    birlestiriliyor: 'görüntü ve ses birleştiriliyor...',
    bitti: ({ n, boyut }) => `Bitti! ${n} dosya · toplam ${boyut}`,
    atlandi: ({ n }) => `${n} video daha önce indirildiği için atlandı.`,
    indirilemedi: ({ n }) => `${n} video indirilemedi (gizli, silinmiş ya da yaş sınırlı olabilir).`,
    hicbirLinkInmedi: 'Hiçbir şey indirilemedi.',
    yeniYok: 'Yeni video yok, hepsi daha önce indirilmiş.',

    // ── Altyazı ──
    altyazi: 'altyazı',
    altyaziElle: 'elle eklenmiş',
    altyaziOtomatik: 'otomatik',
    altyaziCeviri: 'otomatik çeviri',
    altyaziYok: 'Bu videoda altyazı yok.',
    altyaziVar: ({ n }) => `${n} altyazı`,
    altyaziIndirmeOrnek: 'İndirmek için örn: ytdownload "{link}" --altyazi {diller}',

    // ── Etkileşimli mod ──
    linkSor: 'YouTube linkini yapıştır (video, liste ya da kanal; birden fazlası için boşlukla ayır):',
    gecerliLinkGir: 'Geçerli bir link gir (http ile başlamalı).',
    cokluLink: ({ n }) => `${n} link sırayla indirilecek.`,
    videoBilgisiAliniyor: 'Video bilgisi alınıyor',
    videoListedeSor: 'Bu video bir oynatma listesinin içinde. Ne indirelim?',
    sadeceBuVideo: 'Sadece bu video',
    listedenSecerek: 'Oynatma listesinden seçerek',
    hangiVideolar: 'Hangi videolar indirilsin?',
    hepsiN: ({ n }) => `Hepsi (${n} video)`,
    ilkTanesi: 'İlk ... tanesi',
    sonTanesi: 'Son ... tanesi',
    aralikNumara: 'Aralık ya da numaralar',
    tekTekSec: 'Listeden tek tek seç',
    ornIlk: 'örn. ilk 10',
    ornSon: 'örn. son 10',
    ornAralik: 'örn. 5-15 veya 1,3,7-9',
    ornAralikYer: '5-15  ya da  1,3,7-9',
    boslukIsaretle: 'boşluk ile işaretle',
    ilkKac: 'İlk kaç video?',
    sonKac: 'Son kaç video?',
    pozitifSayi: 'Pozitif bir sayı gir.',
    listedeNVideo: ({ n }) => `Listede ${n} video var.`,
    hangiNumaralar: 'Hangi numaralar? (1-{toplam})',
    videolariSec: 'Videoları seç',
    cokluSecimIpucu: '(boşluk: işaretle · a: hepsi · enter: tamam · hiç seçmeden enter: geri)',
    neIndirelim: 'Ne indirelim?',
    videoMp4: 'Video (mp4)',
    sesMp3: 'Sadece ses (mp3)',
    kapakDahil: 'kapak resmi ve bilgilerle',
    kaliteSor: 'Kalite:',
    enIyisi: 'En iyisi',
    enIyisiIpucu: '4K varsa 4K',
    enKucukDosya: 'en küçük dosya',
    enIyiKalite: 'en iyi kalite',
    kisimSor: 'Videonun tamamı mı, bir kısmı mı?',
    tamami: 'Tamamı',
    birKismi: 'Bir kısmı',
    ornKisim: 'örn. 1:30-2:45',
    kisimYazSor: 'Hangi aralık? (video {sure})',
    altyaziSor: 'Altyazı?',
    altyaziIstemiyorum: 'Altyazı istemiyorum',
    altyaziSec: 'Mevcut altyazılardan seç',
    altyaziDilleriSec: 'Altyazı dillerini seç',
    yenilerSor: 'Daha önce indirdiğin videolar?',
    hepsiniIndir: 'Hepsini indir',
    sadeceYeniler: 'Sadece daha önce indirmediklerimi indir',
    sadeceYenilerIpucu: 'listeyi güncellemek için',
    sadeceYenilerKisa: 'sadece yeniler',
    bulundugunKlasor: 'Bulunduğun klasör',
    indirilenler: 'İndirilenler',
    sonYazdigin: 'Son kullandığın klasör',
    baskaKlasor: 'Başka bir klasör yaz...',
    baskaKlasorSec: 'Başka bir klasör seç...',
    pencereAcildi: 'Klasör seçme penceresi açıldı (görünmüyorsa görev çubuğuna bak).',
    klasoruAc: 'İndirdiğimi klasörde göster',
    panodanLink: 'Kopyaladığın link hazır yazıldı. Enter ile devam et ya da başka bir link yapıştır.',
    kapatmakIcin: 'Kapatmak için bir tuşa bas...',
    ffmpegHazirlaniyor: 'İlk açılış: dönüştürücü hazırlanıyor...',
    nereyeKaydet: 'Nereye kaydedeyim?',
    klasorYolu: 'Klasör yolu:',
    klasorOrnek: 'C:\\Users\\...\\Videolar  ya da  ~/Videolar',
    boyutHesaplaniyor: 'Dosya boyutu hesaplanıyor',
    tahminiBoyut: 'Tahmini boyut',
    boyutBilinmiyor: 'Boyut bilinmiyor',
    indirmeyiBaslat: 'İndirmeyi başlat',
    bastanBasla: 'Baştan başla',
    indirmeBasliyor: 'İndirme başlıyor',
    neYapalim: 'Ne yapalım?',
    tekrarDene: 'Tekrar dene',
    ayarlariDegistir: 'Ayarları değiştir',
    baskaLink: 'Başka link',
    baskaBirSey: 'Başka bir şey indirelim mi?',
    yeniLinkIndir: 'Yeni bir link indir',
    ayniListedenBaska: 'Aynı listeden başka videolar seç',

    // ── Komut satırı ──
    aLinkler: 'YouTube linkleri (boş bırakırsan etkileşimli mod açılır)',
    aListeLinki: 'oynatma listesi ya da kanal linki',
    aVideoLinki: 'video linki',
    oSurum: 'sürümü göster',
    oYardim: 'yardımı göster',
    oMp3: 'sadece sesi mp3 olarak indir (kapak resmiyle)',
    oKalite: 'en yüksek çözünürlük, örn. 1080, 720',
    oKlasor: 'kaydedilecek klasör (varsayılan: bulunduğun klasör)',
    oPlaylist: 'link bir oynatma listesiyse tamamını indir',
    oIlk: 'listenin ilk N videosu',
    oSon: 'listenin son N videosu',
    oSec: 'listeden seçilenler, örn. "5-15" ya da "1,3,7-9"',
    oYeni: 'sadece daha önce indirilmemiş videoları indir',
    oAltyazi: 'altyazı dilleri, örn. tr,en (mevcutlar: ytdownload altyazilar LINK)',
    oKes: 'videonun sadece bir kısmı, örn. 1:30-2:45',
    oKapaksiz: 'kapak resmi ve bilgileri dosyaya gömme',
    oDosya: 'linkleri bir txt dosyasından oku (her satıra bir link)',
    oTarayici: 'çerezleri bu tarayıcıdan al (bot kontrolü / yaş sınırı): firefox, chrome, edge...',
    oDil: 'arayüz dili (bu çalıştırma için)',
    kListe: 'oynatma listesindeki videoları numaralarıyla göster (indirmeden)',
    kAltyazilar: 'videoda mevcut altyazıları göster',
    kGuncelle: "yt-dlp'yi şimdi güncelle",
    kDil: 'arayüz dilini kalıcı olarak değiştir',
    kBilgi: 'sürüm ve ayar bilgisi',
    yardimIcin: '(Yardım için: ytdownload --help)',
    indirmekIcinOrnek: 'İndirmek için örn: ytdownload "{link}" --sec 1-5',
    dilKaydedildi: 'Arayüz dili Türkçe olarak kaydedildi.',
    yardimOrnekler: `
Örnekler:
  $ ytdownload                                    etkileşimli mod (önerilen)
  $ ytdownload https://youtu.be/XXXX              en iyi kalitede video
  $ ytdownload https://youtu.be/XXXX --mp3        kapak resimli mp3
  $ ytdownload https://youtu.be/XXXX -k 720 -o ~/Videolar
  $ ytdownload https://youtu.be/XXXX --kes 1:30-2:45
  $ ytdownload LINK1 LINK2 LINK3                  birden fazla link
  $ ytdownload -a linkler.txt                     dosyadaki linkler

Altyazı:
  $ ytdownload altyazilar https://youtu.be/XXXX   mevcut altyazıları göster
  $ ytdownload https://youtu.be/XXXX -s tr,en     Türkçe ve İngilizce altyazıyla

Oynatma listesi ve kanal:
  $ ytdownload liste "LISTE_LINKI"                videoları numaralı göster
  $ ytdownload "LISTE_LINKI"                      hepsini indir
  $ ytdownload "LISTE_LINKI" --ilk 10             ilk 10 video
  $ ytdownload "LISTE_LINKI" --son 10 --mp3       son 10 videonun sesi
  $ ytdownload "LISTE_LINKI" --sec 5-15           5. ile 15. arası
  $ ytdownload "LISTE_LINKI" --yeni               sadece yeni eklenenler

Diğer:
  $ ytdownload dil en                             arayüzü İngilizce yap
  $ ytdownload guncelle                           yt-dlp'yi güncelle
  $ ytdownload LINK -t firefox                    "bot değilim" kontrolünde

Not: Sadece indirme hakkına sahip olduğun içerikler için kullan.`,
  },

  en: {
    // ── General ──
    aciklama: 'A simple command-line tool to download YouTube videos and music from your terminal (powered by yt-dlp).',
    geri: 'Back',
    cik: 'Quit',
    cikildi: 'Bye.',
    cikmakIcin: 'Ctrl+C: quit',
    gorusuruz: 'See you!',
    bosGeri: '(leave empty + Enter: back)',
    basarisiz: '{is} failed',
    videoSayisi: ({ n }) => `${n} video${n === 1 ? '' : 's'}`,
    linkSayisi: ({ n }) => `${n} link${n === 1 ? '' : 's'}`,
    toplamSure: '{sure} total',
    kalan: 'eta',

    // ── yt-dlp setup ──
    ilkCalistirma: 'First run: downloading yt-dlp (one time only)...',
    ytdlpHazir: 'yt-dlp is ready and verified.',
    ytdlpGuncelleniyor: 'Updating yt-dlp (done once a week)...',
    zatenGuncel: '✔ already up to date',
    guncellendi: '✔ updated',
    guncellenemedi: '(could not update, continuing with the current version)',
    ytdlpInternetYok: 'Could not download yt-dlp: check your internet connection and try again.',
    ytdlpGithubHata: 'Could not download yt-dlp (GitHub returned {kod}). Try again later.',
    ozetYok: 'No checksum found for {ad}.',
    baglantiKoptu: 'Connection lost while downloading yt-dlp. Try again.',
    dogrulamaBasarisiz: "Verification failed: the downloaded file's checksum does not match.",
    ffmpegYok: 'ffmpeg not found. Fix it with: npm rebuild -g ffmpeg-static  (or reinstall ytdownload)',
    ytdlpKapandi: 'yt-dlp exited with code {kod}',
    bilinmeyenTarayici: 'Unknown browser: {ad}. Options: {liste}',
    henuzIndirilmedi: 'not downloaded yet',
    konum: 'path',
    dilEtiket: 'language',

    // ── yt-dlp errors ──
    hBot: 'YouTube asked for a bot check (too many requests in a short time). Wait a few minutes and try again, or use a browser you are signed in to: --browser firefox',
    hYas: 'This video is age-restricted. Use a browser you are signed in to: --browser firefox',
    hGizli: 'This video is private.',
    hUye: 'This video is for channel members only.',
    hListeYok: 'Playlist not found or private.',
    hVideoYok: 'Video not found or removed.',
    hUlke: 'This video is blocked in your country.',
    hYayinlanmadi: 'This video has not been released yet.',
    hLink: 'This link is not supported. Make sure it is a YouTube link.',
    hCerez: 'Could not read browser cookies. Close the browser completely and try again, or use --browser firefox.',
    h403: 'YouTube denied access (403). Update yt-dlp with `ytdownload update` and try again.',
    hBaglanti: 'Connection error. Check your internet and try again.',

    // ── Validation ──
    klasorDegil: '"{yol}" is a file, not a folder.',
    gecersizKalite: 'Invalid quality: "{deger}". Examples: 2160, 1440, 1080, 720, 480, 360',
    kisimBicim: 'Format: start-end, e.g. 1:30-2:45 or 0:10-1:05:00',
    kisimSira: 'The end must be after the start.',
    kisimDisinda: 'The start is past the end of the video (the video is {sure} long).',
    altyaziGecersiz: 'Invalid subtitle language: "{d}". Examples: en, tr, de (to see what is available: ytdownload subs LINK)',
    tekSecimKullan: 'Use only one of --first, --last and --select.',
    kesListeOlmaz: '--cut works only for a single video, not for a playlist.',
    kesTekLink: '--cut accepts only one link.',
    dosyaOkunamadi: 'Could not read file: {dosya}',
    bilinmeyenDil: 'Unknown language: {kod}. Options: {liste}',

    // ── Playlist ──
    listeDegil: 'This link is not a playlist. Do not use --playlist / --first / --last / --select for a single video.',
    listedeVideoYok: 'The playlist has no videos.',
    listeBos: 'This playlist is empty or private.',
    enAzBir: 'Select at least 1 video.',
    secimAnlasilamadi: 'Could not understand "{parca}". Examples: 1-10, last 5, 3,7,12-15',
    secimAralikDisi: 'The playlist goes from 1 to {toplam}; "{parca}" is out of range.',
    basliksiz: '(untitled)',
    oynatmaListesi: 'Playlist',
    listeAliniyor: 'Fetching playlist',
    indirilecek: ({ n }) => `${n} video${n === 1 ? '' : 's'} will be downloaded`,
    secildi: ({ n }) => `${n} video${n === 1 ? '' : 's'} selected`,
    dahaVideo: ({ n }) => `${n} more video${n === 1 ? '' : 's'}`,

    // ── Download ──
    durduruldu: 'Download stopped. Run the same command again to resume where it left off.',
    kisimBekle: 'downloading and cutting this part, may take a few minutes. A .part file in the folder is normal until it finishes.',
    altyaziKesilemedi: 'Could not cut the subtitles to this part; their timing may be off.',
    etiketSes: 'audio',
    etiketGoruntu: 'video',
    mp3eDonusturuluyor: 'converting to mp3, adding cover art...',
    birlestiriliyor: 'merging video and audio...',
    bitti: ({ n, boyut }) => `Done! ${n} file${n === 1 ? '' : 's'} · ${boyut} total`,
    atlandi: ({ n }) => `${n} video${n === 1 ? ' was' : 's were'} skipped because already downloaded.`,
    indirilemedi: ({ n }) => `${n} video${n === 1 ? '' : 's'} could not be downloaded (private, removed or age-restricted).`,
    hicbirLinkInmedi: 'Nothing could be downloaded.',
    yeniYok: 'Nothing new, everything was downloaded before.',

    // ── Subtitles ──
    altyazi: 'subtitles',
    altyaziElle: 'uploaded',
    altyaziOtomatik: 'auto-generated',
    altyaziCeviri: 'auto-translated',
    altyaziYok: 'This video has no subtitles.',
    altyaziVar: ({ n }) => `${n} subtitle${n === 1 ? '' : 's'}`,
    altyaziIndirmeOrnek: 'To download, e.g.: ytdownload "{link}" --subs {diller}',

    // ── Interactive mode ──
    linkSor: 'Paste a YouTube link (video, playlist or channel; separate several with spaces):',
    gecerliLinkGir: 'Enter a valid link (must start with http).',
    cokluLink: ({ n }) => `${n} links will be downloaded one after another.`,
    videoBilgisiAliniyor: 'Fetching video info',
    videoListedeSor: 'This video is part of a playlist. What should we download?',
    sadeceBuVideo: 'Just this video',
    listedenSecerek: 'Pick from the playlist',
    hangiVideolar: 'Which videos?',
    hepsiN: ({ n }) => `All (${n} video${n === 1 ? '' : 's'})`,
    ilkTanesi: 'First ...',
    sonTanesi: 'Last ...',
    aralikNumara: 'Range or numbers',
    tekTekSec: 'Pick one by one',
    ornIlk: 'e.g. first 10',
    ornSon: 'e.g. last 10',
    ornAralik: 'e.g. 5-15 or 1,3,7-9',
    ornAralikYer: '5-15  or  1,3,7-9',
    boslukIsaretle: 'mark with space',
    ilkKac: 'How many from the start?',
    sonKac: 'How many from the end?',
    pozitifSayi: 'Enter a positive number.',
    listedeNVideo: ({ n }) => `The playlist has ${n} video${n === 1 ? '' : 's'}.`,
    hangiNumaralar: 'Which numbers? (1-{toplam})',
    videolariSec: 'Select videos',
    cokluSecimIpucu: '(space: mark · a: all · enter: done · enter with nothing marked: back)',
    neIndirelim: 'What should we download?',
    videoMp4: 'Video (mp4)',
    sesMp3: 'Audio only (mp3)',
    kapakDahil: 'with cover art and tags',
    kaliteSor: 'Quality:',
    enIyisi: 'Best',
    enIyisiIpucu: '4K if available',
    enKucukDosya: 'smallest file',
    enIyiKalite: 'best quality',
    kisimSor: 'The whole video or just a part?',
    tamami: 'Whole video',
    birKismi: 'Just a part',
    ornKisim: 'e.g. 1:30-2:45',
    kisimYazSor: 'Which range? (video is {sure})',
    altyaziSor: 'Subtitles?',
    altyaziIstemiyorum: 'No subtitles',
    altyaziSec: 'Pick from available subtitles',
    altyaziDilleriSec: 'Select subtitle languages',
    yenilerSor: 'Videos you downloaded before?',
    hepsiniIndir: 'Download them all',
    sadeceYeniler: 'Only download ones I have not downloaded yet',
    sadeceYenilerIpucu: 'to keep a playlist up to date',
    sadeceYenilerKisa: 'new only',
    bulundugunKlasor: 'Current folder',
    indirilenler: 'Downloads',
    sonYazdigin: 'Last folder you used',
    baskaKlasor: 'Type another folder...',
    baskaKlasorSec: 'Choose another folder...',
    pencereAcildi: 'A folder window has opened (if you cannot see it, check the taskbar).',
    klasoruAc: 'Show my download in its folder',
    panodanLink: 'The link you copied is filled in. Press Enter to continue, or paste another one.',
    kapatmakIcin: 'Press any key to close...',
    ffmpegHazirlaniyor: 'First start: preparing the converter...',
    nereyeKaydet: 'Where should I save it?',
    klasorYolu: 'Folder path:',
    klasorOrnek: 'C:\\Users\\...\\Videos  or  ~/Videos',
    boyutHesaplaniyor: 'Calculating file size',
    tahminiBoyut: 'Estimated size',
    boyutBilinmiyor: 'Size unknown',
    indirmeyiBaslat: 'Start download',
    bastanBasla: 'Start over',
    indirmeBasliyor: 'Starting download',
    neYapalim: 'What now?',
    tekrarDene: 'Try again',
    ayarlariDegistir: 'Change settings',
    baskaLink: 'Another link',
    baskaBirSey: 'Download something else?',
    yeniLinkIndir: 'Download a new link',
    ayniListedenBaska: 'Pick other videos from the same playlist',

    // ── Command line ──
    aLinkler: 'YouTube links (leave empty for interactive mode)',
    aListeLinki: 'playlist or channel link',
    aVideoLinki: 'video link',
    oSurum: 'show version',
    oYardim: 'show help',
    oMp3: 'download audio only as mp3 (with cover art)',
    oKalite: 'maximum resolution, e.g. 1080, 720',
    oKlasor: 'output folder (default: current folder)',
    oPlaylist: 'download the whole playlist',
    oIlk: 'first N videos of the playlist',
    oSon: 'last N videos of the playlist',
    oSec: 'selected videos, e.g. "5-15" or "1,3,7-9"',
    oYeni: 'only download videos that were not downloaded before',
    oAltyazi: 'subtitle languages, e.g. en,tr (to list: ytdownload subs LINK)',
    oKes: 'download only part of the video, e.g. 1:30-2:45',
    oKapaksiz: 'do not embed cover art and tags',
    oDosya: 'read links from a text file (one per line)',
    oTarayici: 'use cookies from this browser (bot check / age limit): firefox, chrome, edge...',
    oDil: 'interface language (for this run)',
    kListe: 'list the videos in a playlist with numbers (no download)',
    kAltyazilar: 'show the subtitles available for a video',
    kGuncelle: 'update yt-dlp now',
    kDil: 'change the interface language permanently',
    kBilgi: 'version and settings info',
    yardimIcin: '(For help: ytdownload --help)',
    indirmekIcinOrnek: 'To download, e.g.: ytdownload "{link}" --select 1-5',
    dilKaydedildi: 'Interface language saved as English.',
    yardimOrnekler: `
Examples:
  $ ytdownload                                    interactive mode (recommended)
  $ ytdownload https://youtu.be/XXXX              video in best quality
  $ ytdownload https://youtu.be/XXXX --mp3        mp3 with cover art
  $ ytdownload https://youtu.be/XXXX -q 720 -o ~/Videos
  $ ytdownload https://youtu.be/XXXX --cut 1:30-2:45
  $ ytdownload LINK1 LINK2 LINK3                  several links
  $ ytdownload -a links.txt                       links from a file

Subtitles:
  $ ytdownload subs https://youtu.be/XXXX         list available subtitles
  $ ytdownload https://youtu.be/XXXX -s en,tr     with English and Turkish subtitles

Playlists and channels:
  $ ytdownload list "PLAYLIST_LINK"               list videos with numbers
  $ ytdownload "PLAYLIST_LINK"                    download all
  $ ytdownload "PLAYLIST_LINK" --first 10         first 10 videos
  $ ytdownload "PLAYLIST_LINK" --last 10 --mp3    audio of the last 10
  $ ytdownload "PLAYLIST_LINK" --select 5-15      videos 5 to 15
  $ ytdownload "PLAYLIST_LINK" --new-only         only newly added videos

Other:
  $ ytdownload lang tr                            switch the interface to Turkish
  $ ytdownload update                             update yt-dlp
  $ ytdownload LINK -b firefox                    when YouTube asks for a bot check

Note: Only download content you have the right to download.`,
  },
};
