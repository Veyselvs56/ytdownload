# ytindir

Terminalden YouTube videosu ve müziği indirmek için basit, Türkçe bir komut satırı aracı.

```
██╗   ██╗████████╗██╗███╗   ██╗██████╗ ██╗██████╗
╚██╗ ██╔╝╚══██╔══╝██║████╗  ██║██╔══██╗██║██╔══██╗
 ╚████╔╝    ██║   ██║██╔██╗ ██║██║  ██║██║██████╔╝
  ╚██╔╝     ██║   ██║██║╚██╗██║██║  ██║██║██╔══██╗
   ██║      ██║   ██║██║ ╚████║██████╔╝██║██║  ██║
   ╚═╝      ╚═╝   ╚═╝╚═╝  ╚═══╝╚═════╝ ╚═╝╚═╝  ╚═╝
          developed by Veyselvs56
```

- 🎬 Video (mp4) ya da sadece ses (mp3)
- 📺 Kalite seçimi: 1080p, 720p, 480p...
- 📃 Oynatma listesi desteği
- 🧭 Komut bilmeyenler için soru soran etkileşimli mod
- 📊 Hız ve kalan süreli ilerleme çubuğu
- 🇹🇷 Türkçe arayüz, Türkçe karakterli dosya adları
- 📱 Telefonda ve WhatsApp'ta açılan dosyalar (H.264 + AAC tercih edilir)

Arka planda [yt-dlp](https://github.com/yt-dlp/yt-dlp) kullanır. YouTube bir şeyi değiştirdiğinde
`ytindir guncelle` yazman yeterli.

## Kurulum

[Node.js](https://nodejs.org) 18 veya üstü gerekir.

```bash
npm install -g github:Veyselvs56/ytindir
```

İlk çalıştırmada yt-dlp, resmi GitHub sürümünden bir kereye mahsus indirilir ve SHA-256 ile
doğrulanır. ffmpeg paketle birlikte gelir; Deno ya da başka bir şey kurmana gerek yok.

Kaldırmak için:

```bash
npm uninstall -g ytindir
```

## Kullanım

### Etkileşimli mod

Sadece şunu yaz, gerisini araç sorar:

```bash
ytindir
```

```
◇  YouTube linkini yapıştır:
│  https://www.youtube.com/watch?v=...
◇  Video başlığı (13:23 · Kanal)
◆  Ne indirelim?
│  ● Video (mp4)
│  ○ Sadece ses (mp3)
◆  Kalite:
│  ● En iyisi
│  ○ 1080p
│  ○ 720p
```

### Komutla

```bash
ytindir https://youtu.be/XXXX                # en iyi kalitede video (mp4)
ytindir https://youtu.be/XXXX --mp3          # sadece ses (mp3)
ytindir https://youtu.be/XXXX -k 720         # en fazla 720p
ytindir https://youtu.be/XXXX -o ~/Videolar  # belirli klasöre kaydet
ytindir "https://youtube.com/playlist?list=XXXX" --playlist
ytindir guncelle                             # yt-dlp'yi güncelle
ytindir bilgi                                # sürüm bilgisi
```

| Seçenek | Açıklama |
|---|---|
| `-m, --mp3` | Sadece sesi mp3 olarak indir |
| `-k, --kalite <piksel>` | En yüksek çözünürlük (1080, 720, 480...) |
| `-o, --klasor <yol>` | Kaydedilecek klasör (varsayılan: bulunduğun klasör) |
| `-p, --playlist` | Oynatma listesinin tamamını indir |
| `-v, --version` | Sürümü göster |
| `-h, --help` | Yardımı göster |

Açılıştaki karşılama ekranını kapatmak için `YTINDIR_BANNER=0` ortam değişkenini ayarlayabilirsin.

## Sorun giderme

| Sorun | Çözüm |
|---|---|
| `Sign in to confirm you're not a bot`, `HTTP Error 403` | `ytindir guncelle` |
| `ytindir` komutu bulunamıyor | Terminali kapatıp aç; npm'in global klasörü PATH'te olmalı |
| Video açılmıyor | `-k 1080` ile dene; 1080p üstü bazen sadece VP9/AV1 olarak gelir |

## Nasıl çalışır?

1. `package.json` içindeki `bin` alanı, npm'in `ytindir` komutunu PATH'e bağlamasını sağlar.
2. Komut çalışınca Node, yt-dlp'yi alt süreç olarak başlatır. YouTube'un oynatıcı kodunu
   çözmek için yt-dlp'ye JavaScript çalıştırıcısı olarak Node'un kendisi verilir.
3. yt-dlp videonun format listesini alır. Yüksek kalitelerde görüntü ve ses ayrı indirilir,
   sonra ffmpeg ile tek mp4 dosyasında birleştirilir.
4. yt-dlp'nin çıktısı satır satır okunur ve ilerleme çubuğuna çevrilir.

```
bin/cli.js          komutlar ve seçenekler
src/ytdlp.js        yt-dlp'yi indirme, doğrulama, güncelleme
src/indir.js        indirme ve ilerleme çubuğu
src/etkilesimli.js  soru soran mod
src/banner.js       karşılama ekranı
```

## Geliştirme

```bash
git clone https://github.com/Veyselvs56/ytindir.git
cd ytindir
npm install
npm link        # ytindir komutu bu klasörü kullanır
```

## Yasal not

Bu araç yalnızca indirme hakkına sahip olduğun içerikler için (kendi videoların, Creative Commons
lisanslı içerikler vb.) kullanılmalıdır. YouTube'un kullanım şartlarına uymak kullanıcının
sorumluluğundadır.

## Lisans

[MIT](LICENSE) © Veyselvs56
