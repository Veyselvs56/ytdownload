# ytdownload

[![test](https://github.com/Veyselvs56/ytdownload/actions/workflows/test.yml/badge.svg)](https://github.com/Veyselvs56/ytdownload/actions/workflows/test.yml)

[🇹🇷 Türkçe](README.md) · 🇬🇧 English

A simple command-line tool to download YouTube videos and music from your terminal.

```
██╗   ██╗████████╗██████╗  ██████╗ ██╗    ██╗███╗   ██╗██╗      ██████╗  █████╗ ██████╗
╚██╗ ██╔╝╚══██╔══╝██╔══██╗██╔═══██╗██║    ██║████╗  ██║██║     ██╔═══██╗██╔══██╗██╔══██╗
 ╚████╔╝    ██║   ██║  ██║██║   ██║██║ █╗ ██║██╔██╗ ██║██║     ██║   ██║███████║██║  ██║
  ╚██╔╝     ██║   ██║  ██║██║   ██║██║███╗██║██║╚██╗██║██║     ██║   ██║██╔══██║██║  ██║
   ██║      ██║   ██████╔╝╚██████╔╝╚███╔███╔╝██║ ╚████║███████╗╚██████╔╝██║  ██║██████╔╝
   ╚═╝      ╚═╝   ╚═════╝  ╚═════╝  ╚══╝╚══╝ ╚═╝  ╚═══╝╚══════╝ ╚═════╝ ╚═╝  ╚═╝╚═════╝
                                developed by Veyselvs56
```

- 🎬 Video (mp4) or audio only (mp3), choose the quality (4K down to 360p)
- 🎵 Cover art, title and artist tags embedded in mp3 files
- 💬 Subtitles: lists the subtitles a video actually has and lets you pick
- ✂️ Download only part of a video (e.g. 1:30-2:45)
- 📃 Playlists and channels: all, first 10, last 10, 5-15, or pick one by one
- 🆕 Only download what you have not downloaded before (keep playlists in sync)
- 🔗 Several links at once, or links from a text file
- 🧭 Interactive mode that asks questions; go back from any screen, your choices are kept
- 📊 Progress bar with size, speed and ETA; estimated size before downloading
- 🌍 English and Turkish interface
- 📱 Files that play on phones and WhatsApp (prefers H.264 + AAC)
- ⏯️ Interrupted downloads resume where they left off
- 🔄 yt-dlp updates itself once a week

Powered by [yt-dlp](https://github.com/yt-dlp/yt-dlp).

## Install

### Windows: single file (easiest)

1. **[Download ytdownload.exe](https://github.com/Veyselvs56/ytdownload/releases/latest/download/ytdownload.exe)**
2. Double-click it. Nothing else to install.
3. Copy a video link on YouTube; when the program opens the link is filled in. Press Enter and answer the questions.

The first start takes a little longer while the required parts are downloaded and prepared. To remove it,
delete the file and the `C:\Users\YOU\.ytdownload` folder.

#### If Windows blocks it

The program is not digitally signed, so Windows may warn you. If you downloaded it from this page:

| What you see | What to do |
|---|---|
| The browser (Edge) stopped the download | Open downloads with `Ctrl+J`, then **⋯ → Keep → Keep anyway** next to the file |
| Blue screen: "Windows protected your PC" | **More info → Run anyway** |
| Blocked by "Smart App Control" | It has no way to allow a single app, so the `.exe` will not open on that PC. You can try the npm way below; it has not been tested with Smart App Control on, and the download components may be blocked too |

### With npm (Windows, macOS, Linux)

Requires [Node.js](https://nodejs.org) 20.12 or newer; Git is not needed. On Windows, paste this
into Command Prompt (cmd):

```bash
npm install -g https://github.com/Veyselvs56/ytdownload/archive/refs/heads/main.tar.gz
```

To update to a new version:

```bash
npm install -g --prefer-online https://github.com/Veyselvs56/ytdownload/archive/refs/heads/main.tar.gz
```

On first run, yt-dlp is downloaded once from its official GitHub release and verified with
SHA-256. ffmpeg comes bundled; you do not need to install Deno or anything else.

The interface follows your system language (Turkish if your computer is in Turkish, otherwise
English). To force English: `ytdownload lang en`.

Uninstall: `npm uninstall -g ytdownload-cli`

## Interactive mode (recommended)

Just type this and answer the questions:

```bash
ytdownload
```

```
◇  Paste a YouTube link:
│  https://www.youtube.com/watch?v=...
◇  Video title (13:23 · Channel · 3 subtitles)
◇  What should we download?         → Video (mp4)
◇  Quality:                         → 1080p
◇  The whole video or just a part?  → Whole video
◇  Subtitles?                       → Pick from available subtitles
◇  Select subtitle languages        → English (auto-generated), Turkish
◇  Where should I save it?          → Downloads
◇  Estimated size: ~418.6 MB · 1080p
◆  1 video · mp4 · 1080p · subtitles: en-orig, tr → C:\Users\...\Downloads
│  ● ▶ Start download
│  ○ ← Back
│  ○ ↺ Start over
```

- Every menu has **← Back**, which returns to exactly the previous screen with your choices kept.
- In text boxes, leave the box empty and press Enter to go back.
- Paste several links separated by spaces to download them all.
- For a playlist link it asks which videos you want (all / first ... / last ... / range / one by one).
- When finished it asks "Download something else?"; on errors you get Try again / Change settings.
- Press `Ctrl+C` to quit.

## Command line

```bash
ytdownload https://youtu.be/XXXX                 # best quality video (mp4)
ytdownload https://youtu.be/XXXX --mp3           # mp3 with cover art
ytdownload https://youtu.be/XXXX -q 720          # at most 720p
ytdownload https://youtu.be/XXXX -o ~/Videos     # to a specific folder
ytdownload https://youtu.be/XXXX --cut 1:30-2:45 # only this part
ytdownload LINK1 LINK2 LINK3                     # several links
ytdownload -a links.txt                          # links from a file (one per line)
```

### Subtitles

```bash
ytdownload subs https://youtu.be/XXXX            # list available subtitles
ytdownload https://youtu.be/XXXX -s en,tr        # with English and Turkish subtitles
```

Subtitles are saved as `.srt` files next to the video and also embedded in the mp4 (toggle
them in your player). Uploaded subtitles are preferred; otherwise YouTube's auto-generated ones
are used.

### Playlists and channels

```bash
ytdownload list "PLAYLIST_LINK"                  # list videos with numbers, no download
ytdownload "PLAYLIST_LINK"                       # download all
ytdownload "PLAYLIST_LINK" --first 10            # first 10
ytdownload "PLAYLIST_LINK" --last 10 --mp3       # audio of the last 10
ytdownload "PLAYLIST_LINK" --select 5-15         # videos 5 to 15
ytdownload "PLAYLIST_LINK" --select 1,4,9-12     # only these numbers
ytdownload "PLAYLIST_LINK" --new-only            # only ones you have not downloaded
ytdownload list "https://www.youtube.com/@channel"  # channels work too
```

Files go into a folder named after the playlist, as `001 - Title.mp4` in playlist order.
Private or removed videos are skipped and the rest keep downloading.

`--new-only`: ytdownload records every downloaded video in `~/.ytdownload/arsiv.txt`. With
`--new-only`, videos in that list are skipped — great for syncing a playlist every week.

### Options

| Option | Description |
|---|---|
| `-m, --mp3` | Audio only as mp3 (with cover art) |
| `-q, --quality <pixels>` | Maximum resolution (2160, 1080, 720...) |
| `-o, --output <folder>` | Output folder (default: current folder) |
| `-p, --playlist` | Download the whole playlist |
| `--first <n>` / `--last <n>` | First / last N videos of the playlist |
| `--select <numbers>` | Selected videos: `5-15`, `1,3,7-9` |
| `--new-only` | Only videos not downloaded before |
| `-s, --subs <langs>` | Subtitle languages: `en,tr` |
| `--cut <range>` | Part of the video: `1:30-2:45` |
| `--skip-cover` | Do not embed cover art and tags |
| `-a, --batch <file>` | Read links from a file |
| `-b, --browser <name>` | Use cookies from a browser (firefox, chrome, edge...) |
| `--lang <tr\|en>` | Interface language (for this run) |

The Turkish option names work too (`--kalite`, `--klasor`, `--ilk`, `--son`, `--sec`, ...).

### Other commands

| Command | What it does |
|---|---|
| `ytdownload list <link>` | Lists the videos in a playlist with numbers |
| `ytdownload subs <link>` | Lists the subtitles available for a video |
| `ytdownload lang en` | Switches the interface to English permanently (`ytdownload lang tr` for Turkish) |
| `ytdownload update` | Updates yt-dlp now |
| `ytdownload info` | Version and settings |

### Environment variables

| Variable | What it does |
|---|---|
| `YTDOWNLOAD_LANG=en` | Interface language |
| `YTDOWNLOAD_BANNER=0` | Hide the welcome banner |
| `YTDOWNLOAD_UPDATE=0` | Turn off the weekly yt-dlp update |
| `YTDOWNLOAD_DEBUG=1` | Also show yt-dlp warnings |

## Troubleshooting

| Problem | Fix |
|---|---|
| "YouTube asked for a bot check" | Wait a few minutes. Otherwise use a browser you are signed in to YouTube with: `-b firefox` (Chrome/Edge cookies may be locked while the browser is open — close it first) |
| "This video is age-restricted" | `-b firefox` (signed-in browser) |
| "YouTube denied access (403)" | `ytdownload update` |
| Download was interrupted | Run the same command again; it resumes |
| "requires Node.js 20.12 or newer" | Update Node from https://nodejs.org |
| "ffmpeg not found" | `npm rebuild -g ffmpeg-static` or reinstall ytdownload |
| `ytdownload` command not found | Reopen the terminal; npm's global folder must be on PATH |
| Video does not play | Try `-q 1080`; above 1080p YouTube sometimes only offers VP9/AV1 |

## How it works

1. The `bin` field in `package.json` makes npm put the `ytdownload` command on your PATH.
2. When you run it, Node starts yt-dlp as a child process. yt-dlp needs a JavaScript runtime to
   decode YouTube's player code; ytdownload hands it Node itself.
3. yt-dlp fetches the list of formats. For high qualities video and audio are downloaded
   separately and merged into one mp4 with ffmpeg; cover art and subtitles are embedded with ffmpeg too.
4. yt-dlp's output is read line by line and turned into the progress bar.

The source code (variable names and comments) is in Turkish; see the file map in the
[Turkish README](README.md#nasıl-çalışır).

## Development

```bash
git clone https://github.com/Veyselvs56/ytdownload.git
cd ytdownload
npm install
npm test        # unit tests
npm link        # the ytdownload command now uses this folder
```

On every push, GitHub Actions runs the tests on Windows, macOS and Linux (Node 20 and 22).

To build the Windows program (on Windows): `npm run exe` → `dist/ytdownload.exe`. Pushing a tag such as `v0.3.0`
makes GitHub Actions build it and add it to the Releases page.

## Legal

Only use this tool for content you have the right to download (your own videos, Creative Commons
licensed content, etc.). Complying with YouTube's Terms of Service is your responsibility.

## License

[MIT](LICENSE) © Veyselvs56

`ytdownload.exe` also contains, as a separate program, [ffmpeg](https://ffmpeg.org) (GPL-3.0), and
[Node.js](https://github.com/nodejs/node) (MIT). ffmpeg binary and source information:
[ffmpeg-static](https://github.com/eugeneware/ffmpeg-static).
