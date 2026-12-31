# ytdownload

[![test](https://github.com/Veyselvs56/ytdownload/actions/workflows/test.yml/badge.svg)](https://github.com/Veyselvs56/ytdownload/actions/workflows/test.yml)

🇹🇷 Türkçe · [🇬🇧 English](README.en.md)

Terminalden YouTube videosu ve müziği indirmek için basit bir komut satırı aracı.

```
██╗   ██╗████████╗██████╗  ██████╗ ██╗    ██╗███╗   ██╗██╗      ██████╗  █████╗ ██████╗
╚██╗ ██╔╝╚══██╔══╝██╔══██╗██╔═══██╗██║    ██║████╗  ██║██║     ██╔═══██╗██╔══██╗██╔══██╗
 ╚████╔╝    ██║   ██║  ██║██║   ██║██║ █╗ ██║██╔██╗ ██║██║     ██║   ██║███████║██║  ██║
  ╚██╔╝     ██║   ██║  ██║██║   ██║██║███╗██║██║╚██╗██║██║     ██║   ██║██╔══██║██║  ██║
   ██║      ██║   ██████╔╝╚██████╔╝╚███╔███╔╝██║ ╚████║███████╗╚██████╔╝██║  ██║██████╔╝
   ╚═╝      ╚═╝   ╚═════╝  ╚═════╝  ╚══╝╚══╝ ╚═╝  ╚═══╝╚══════╝ ╚═════╝ ╚═╝  ╚═╝╚═════╝
                                developed by Veyselvs56
```

- 🎬 Video (mp4) ya da sadece ses (mp3), kalite seçimi (4K'dan 360p'ye)
- 🎵 mp3'lere kapak resmi, başlık ve sanatçı bilgisi gömülür
- 💬 Altyazı: videoda mevcut altyazıları listeler, istediklerini seçersin
- ✂️ Videonun sadece bir kısmını indirme (örn. 1:30-2:45)
- 📃 Oynatma listesi ve kanal: hepsi, ilk 10, son 10, 5-15 arası ya da tek tek seçerek
- 🆕 Sadece daha önce indirmediklerini indirme (listeleri güncel tutmak için)
- 🔗 Birden fazla link ya da bir dosyadaki linkler
- 🧭 Soru soran etkileşimli mod; her ekrandan geri dönme, seçimler korunur
- 📊 Boyut, hız ve kalan süreli ilerleme çubuğu, indirmeden önce tahmini boyut
- 🌍 Türkçe ve İngilizce arayüz
- 📱 Telefonda ve WhatsApp'ta açılan dosyalar (H.264 + AAC tercih edilir)
- ⏯️ Yarıda kalan indirme aynı komutla kaldığı yerden devam eder
- 🔄 yt-dlp haftada bir kendiliğinden güncellenir

Arka planda [yt-dlp](https://github.com/yt-dlp/yt-dlp) kullanır.

## Kurulum

### Windows: tek dosya (en kolayı)

1. **[ytdownload.exe'yi indir](https://github.com/Veyselvs56/ytdownload/releases/latest/download/ytdownload.exe)**
2. İndirdiğin dosyaya çift tıkla. Başka bir şey kurman gerekmez.
3. YouTube'da videonun linkini kopyala; program açılınca link hazır gelir, Enter'a bas ve soruları yanıtla.

İlk açılışta gerekli parçalar indirilip hazırlanır, bu yüzden biraz uzun sürer. Kaldırmak için dosyayı ve
`C:\Users\ADIN\.ytdownload` klasörünü sil.

#### Windows engellerse

Program dijital olarak imzalı olmadığı için Windows uyarı verebilir. Dosyayı bu sayfadan indirdiysen:

| Ne görüyorsun? | Ne yapmalısın? |
|---|---|
| Tarayıcı (Edge) indirmeyi durdurdu | `Ctrl+J` ile indirilenleri aç, dosyanın yanındaki **⋯ → Sakla → Yine de sakla** |
| Mavi ekran: "Windows kişisel bilgisayarınızı korudu" | **Ek bilgi → Yine de çalıştır** |
| "Akıllı Uygulama Denetimi" engelledi | Bu koruma tek bir programa izin vermeye olanak tanımaz, `.exe` o bilgisayarda açılmaz. Aşağıdaki npm yolunu deneyebilirsin; bu koruma açıkken henüz denenmedi, indirme parçaları da engellenebilir |

### npm ile (Windows, macOS, Linux)

[Node.js](https://nodejs.org) 20.12 veya üstü gerekir, Git gerekmez. Windows'ta bu komutu
Komut İstemi'ne (cmd) yapıştır:

```bash
npm install -g https://github.com/Veyselvs56/ytdownload/archive/refs/heads/main.tar.gz
```

Yeni sürüme geçmek için:

```bash
npm install -g --prefer-online https://github.com/Veyselvs56/ytdownload/archive/refs/heads/main.tar.gz
```

İlk çalıştırmada yt-dlp, resmi GitHub sürümünden bir kereye mahsus indirilir ve SHA-256 ile
doğrulanır. ffmpeg paketle birlikte gelir; Deno ya da başka bir şey kurmana gerek yok.

Kaldırmak için: `npm uninstall -g ytdownload-cli`

## Etkileşimli mod (önerilen)

Sadece şunu yaz, gerisini araç sorar:

```bash
ytdownload
```

```
◇  YouTube linkini yapıştır:
│  https://www.youtube.com/watch?v=...
◇  Video başlığı (13:23 · Kanal · 3 altyazı)
◇  Ne indirelim?            → Video (mp4)
◇  Kalite:                  → 1080p
◇  Videonun tamamı mı?      → Tamamı
◇  Altyazı?                 → Mevcut altyazılardan seç
◇  Altyazı dillerini seç    → Türkçe, English (otomatik)
◇  Nereye kaydedeyim?       → İndirilenler
◇  Tahmini boyut: ~418.6 MB · 1080p
◆  1 video · mp4 · 1080p · altyazı: tr, en-orig → C:\Users\...\Downloads
│  ● ▶ İndirmeyi başlat
│  ○ ← Geri
│  ○ ↺ Baştan başla
```

- Her menüde **← Geri** vardır ve tam olarak önceki ekrana döner; önceki seçimlerin korunur.
- Yazı kutularında geri dönmek için kutuyu boş bırakıp Enter'a bas.
- Birden fazla linki boşlukla ayırarak yapıştırabilirsin.
- Oynatma listesi linki verirsen hangi videoları istediğini sorar (hepsi / ilk ... / son ... / aralık / tek tek).
- İndirme bitince "Başka bir şey indirelim mi?" diye sorar; hata olursa Tekrar dene / Ayarları değiştir gelir.
- Çıkmak için `Ctrl+C`.

## Komutla kullanım

```bash
ytdownload https://youtu.be/XXXX                  # en iyi kalitede video (mp4)
ytdownload https://youtu.be/XXXX --mp3            # kapak resimli mp3
ytdownload https://youtu.be/XXXX -k 720           # en fazla 720p
ytdownload https://youtu.be/XXXX -o ~/Videolar    # belirli klasöre
ytdownload https://youtu.be/XXXX --kes 1:30-2:45  # sadece bu kısım
ytdownload LINK1 LINK2 LINK3                      # birden fazla link
ytdownload -a linkler.txt                         # dosyadaki linkler (her satıra bir tane)
```

### Altyazı

```bash
ytdownload altyazilar https://youtu.be/XXXX       # mevcut altyazıları göster
ytdownload https://youtu.be/XXXX -s tr,en         # Türkçe ve İngilizce altyazıyla
```

Altyazılar videonun yanına `.srt` dosyası olarak kaydedilir ve mp4'ün içine de gömülür
(oynatıcıdan açıp kapatabilirsin). Videoyu yükleyenin eklediği altyazı varsa o, yoksa YouTube'un
otomatik altyazısı alınır.

### Oynatma listesi ve kanal

```bash
ytdownload liste "LISTE_LINKI"                    # videoları numaralarıyla göster, indirme
ytdownload "LISTE_LINKI"                          # hepsini indir
ytdownload "LISTE_LINKI" --ilk 10                 # ilk 10
ytdownload "LISTE_LINKI" --son 10 --mp3           # son 10'un sesi
ytdownload "LISTE_LINKI" --sec 5-15               # 5. ile 15. arası
ytdownload "LISTE_LINKI" --sec 1,4,9-12           # sadece bu numaralar
ytdownload "LISTE_LINKI" --yeni                   # sadece daha önce indirmediklerin
ytdownload liste "https://www.youtube.com/@kanal" # kanal da olur
```

Dosyalar liste adıyla açılan bir klasöre `001 - Başlık.mp4` biçiminde, listedeki sırasıyla
kaydedilir. Gizli ya da silinmiş videolar atlanır, diğerleri inmeye devam eder.

`--yeni`: ytdownload indirdiği her videoyu `~/.ytdownload/arsiv.txt` dosyasına yazar. `--yeni` verilince
bu listede olanlar atlanır; bir listeyi her hafta güncellemek için idealdir.

### Seçenekler

| Seçenek | Açıklama |
|---|---|
| `-m, --mp3` | Sadece sesi mp3 olarak indir (kapak resmiyle) |
| `-k, --kalite <piksel>` | En yüksek çözünürlük (2160, 1080, 720...) |
| `-o, --klasor <yol>` | Kaydedilecek klasör (varsayılan: bulunduğun klasör) |
| `-p, --playlist` | Oynatma listesinin tamamını indir |
| `--ilk <sayı>` / `--son <sayı>` | Listenin ilk / son N videosu |
| `--sec <numaralar>` | Listeden seçilenler: `5-15`, `1,3,7-9` |
| `--yeni` | Sadece daha önce indirilmemiş videolar |
| `-s, --altyazi <diller>` | Altyazı dilleri: `tr,en` |
| `--kes <aralık>` | Videonun bir kısmı: `1:30-2:45` |
| `--kapaksiz` | Kapak resmi ve bilgileri gömme |
| `-a, --dosya <txt>` | Linkleri dosyadan oku |
| `-t, --tarayici <ad>` | Çerezleri tarayıcıdan al (firefox, chrome, edge...) |
| `--dil <tr\|en>` | Arayüz dili (bu çalıştırma için) |

İngilizce adlar da her zaman çalışır: `--quality`, `--output`, `--first`, `--last`, `--select`,
`--new-only`, `--subs`, `--cut`, `--skip-cover`, `--batch`, `--browser`, `--lang`.

### Diğer komutlar

| Komut | Ne yapar |
|---|---|
| `ytdownload liste <link>` | Listedeki videoları numaralarıyla gösterir |
| `ytdownload altyazilar <link>` | Videodaki altyazıları gösterir |
| `ytdownload dil en` | Arayüzü kalıcı olarak İngilizce yapar (`ytdownload dil tr` geri alır) |
| `ytdownload guncelle` | yt-dlp'yi hemen günceller |
| `ytdownload bilgi` | Sürüm ve ayar bilgisi |

### Dil

Bilgisayarının dili Türkçe ise arayüz Türkçe, değilse İngilizce açılır. Değiştirmek için
`ytdownload dil en`, sadece bir kez için `--dil en`.

### Ortam değişkenleri

| Değişken | Ne yapar |
|---|---|
| `YTDOWNLOAD_LANG=en` | Arayüz dili |
| `YTDOWNLOAD_BANNER=0` | Açılıştaki karşılama ekranını gösterme |
| `YTDOWNLOAD_UPDATE=0` | yt-dlp'nin haftalık otomatik güncellemesini kapat |
| `YTDOWNLOAD_DEBUG=1` | yt-dlp'nin uyarılarını da göster |

## Sorun giderme

| Sorun | Çözüm |
|---|---|
| "YouTube bot kontrolü istedi" | Birkaç dakika bekle. Olmazsa YouTube'a giriş yaptığın tarayıcıyı ver: `-t firefox` (Chrome/Edge açıkken çerezleri okunamayabilir, önce tarayıcıyı kapat) |
| "Video yaş sınırlı" | `-t firefox` (giriş yapılmış tarayıcı) |
| "YouTube erişimi reddetti (403)" | `ytdownload guncelle` |
| İndirme yarıda kaldı | Aynı komutu tekrar çalıştır; kaldığı yerden devam eder |
| "Node.js 20.12 ya da daha yenisi gerekiyor" | https://nodejs.org adresinden Node'u güncelle |
| "ffmpeg bulunamadı" | `npm rebuild -g ffmpeg-static` ya da ytdownload'u yeniden kur |
| `ytdownload` komutu bulunamıyor | Terminali kapatıp aç; npm'in global klasörü PATH'te olmalı |
| Video açılmıyor | `-k 1080` ile dene; 1080p üstü bazen sadece VP9/AV1 olarak gelir |

## Nasıl çalışır?

1. `package.json` içindeki `bin` alanı, npm'in `ytdownload` komutunu PATH'e bağlamasını sağlar.
2. Komut çalışınca Node, yt-dlp'yi alt süreç olarak başlatır. YouTube'un oynatıcı kodunu
   çözmek için yt-dlp'ye JavaScript çalıştırıcısı olarak Node'un kendisi verilir.
3. yt-dlp videonun format listesini alır. Yüksek kalitelerde görüntü ve ses ayrı indirilir,
   sonra ffmpeg ile tek mp4 dosyasında birleştirilir; kapak ve altyazılar da ffmpeg ile gömülür.
4. yt-dlp'nin çıktısı satır satır okunur ve ilerleme çubuğuna çevrilir.

```
bin/cli.js          giriş: Node sürüm kontrolü
src/komutlar.js     komutlar ve seçenekler (iki dilli)
src/etkilesimli.js  soru soran mod (geri dönülebilir ekranlar)
src/indir.js        indirme, ilerleme çubuğu, yt-dlp argümanları
src/ytdlp.js        yt-dlp'yi indirme, doğrulama, güncelleme
src/liste.js        oynatma listesi ve seçim ("ilk 10", "5-15"...)
src/altyazi.js      mevcut altyazıları bulma
src/altyazikes.js   kesilen videoda altyazıyı da kesme
src/dil.js          Türkçe / İngilizce metinler
src/hatalar.js      anlaşılır hata mesajları
src/bicim.js        boyut / süre / zaman biçimleme
src/ayarlar.js      ~/.ytdownload: ayarlar ve arşiv
src/banner.js       karşılama ekranı
src/ffmpeg.js       ffmpeg'in yeri
src/sistem.js       pano, klasör penceresi, klasörde gösterme
src/exe.js          .exe olarak mı çalışıyoruz?
exe/                tek dosyalık Windows programını derleme
test/               birim testleri (npm test)
```

## Geliştirme

```bash
git clone https://github.com/Veyselvs56/ytdownload.git
cd ytdownload
npm install
npm test        # birim testleri
npm link        # ytdownload komutu bu klasörü kullanır
```

Her push'ta testler GitHub Actions ile Windows, macOS ve Linux'ta (Node 20 ve 22) çalışır.

Windows programını derlemek için (Windows'ta): `npm run exe` → `dist/ytdownload.exe`. `v0.3.0` gibi bir
etiket gönderilince GitHub Actions bunu derleyip Releases sayfasına koyar.

## Yasal not

Bu araç yalnızca indirme hakkına sahip olduğun içerikler için (kendi videoların, Creative Commons
lisanslı içerikler vb.) kullanılmalıdır. YouTube'un kullanım şartlarına uymak kullanıcının
sorumluluğundadır.

## Lisans

[MIT](LICENSE) © Veyselvs56

`ytdownload.exe` içinde ayrı bir program olarak GPL-3.0 lisanslı [ffmpeg](https://ffmpeg.org) ve MIT lisanslı
[Node.js](https://github.com/nodejs/node) bulunur. ffmpeg dosyası ve kaynak kod bilgisi:
[ffmpeg-static](https://github.com/eugeneware/ffmpeg-static).
