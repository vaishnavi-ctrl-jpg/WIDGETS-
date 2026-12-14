# Flutter Beats

[**Try the interactive demo**](https://vaishnavi-ctrl-jpg.github.io/WIDGETS-/flutter-beats/)

A pink pixel music player with animated bunny album art, an animated equalizer, and five built-in tracks, from a music-box waltz to ocean surf.

- Press **Play** to start **tuturina**, an original music-box tune. The pink buttons play, pause, and switch tracks; the progress bar seeks through the current track.
- Press **Next Track** to hear **Locked In, Kinda** (a mellow study beat), **Sea You Offline** (rolling surf), **mocqweenbirdz** (woodland birdsong), and **Meadow Dreams** (lo-fi synth). The two soundscapes have no music.
- Use **+ Add Songs** to choose or drop a local audio file. The file stays on your device.
- You can also paste a **direct HTTPS audio link**, for example a URL that opens an MP3 or WAV file. Normal music and video page links won’t play here. Linked audio needs internet access and a host that permits playback in a browser.
- Added tracks last until you close or refresh the page. Built-in tracks and local files work offline.

## Install on Windows

1. Install [Rainmeter](https://www.rainmeter.net/) once if you don't already have it.
2. [Download Flutter-Beats.rmskin](downloads/Flutter-Beats.rmskin?raw=true), then double-click it in Downloads. Don't unzip it.
3. Leave **Load included skins** checked and click **Install**.
4. Drag the title bar to move the widget. Hover over it and scroll up or down to resize it.

All five songs are included, and **+ Add Songs** accepts local MP3 or WAV files. The installer includes an unsigned audio plug-in for 32-bit and 64-bit Rainmeter; no separate player is needed. Direct audio URLs remain browser-only.

[Rainmeter source and build notes](downloads/Rainmeter-Source.zip?raw=true). The package passed offline checks; this update has not been smoke-tested on Windows.

## Download and open

1. [Download the ZIP](downloads/Flutter-Beats.zip?raw=true) and extract it.
2. Open `Flutter-Beats.html` in Chrome, Edge, or Firefox.
3. Press **Play** to start. No installation is needed.

## Files and development

[`Flutter-Beats.html`](Flutter-Beats.html) contains the complete source: pixel artwork, player controls, embedded MP3 playlist, and Web Audio synthesizer. There is no build step. Keep the [published copy](../../docs/flutter-beats/index.html) and the download ZIP in sync when updating it.
