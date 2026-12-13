# Flutter Beats

[**Try the interactive demo**](https://vaishnavi-ctrl-jpg.github.io/WIDGETS-/flutter-beats/)

A pink pixel music player with animated bunny album art, three built-in synth tracks, and an animated equalizer.

- Press **Play** to start a demo track. Use **Previous/Next** or drag the progress bar to seek.
- Use **+ Add Songs** to choose or drop a local audio file. Files are played in your browser and aren't uploaded.
- Paste a Spotify track, album, playlist, or episode link to try Spotify's embedded player. The pink Play/Pause button controls Spotify when its player is ready. For podcast episodes, the pink progress bar uses Spotify's real timing and supports seeking. Spotify's own card stays visible below the widget. The widget does not access your Spotify account. What you can play depends on Spotify and your browser; the **Open in Spotify** link is available as a fallback.
- The added tracks last for the current session. The built-in tracks and local files work offline; Spotify requires internet.

## Download and open

1. [Download the ZIP](downloads/Flutter-Beats.zip?raw=true) and extract it.
2. Open `Flutter-Beats.html` in Chrome, Edge, or Firefox.
3. Press **Play** to start. No Rainmeter or app installation is needed.

## Files and development

[`Flutter-Beats.html`](Flutter-Beats.html) contains the complete source: pixel artwork, player controls, playlists, and Web Audio synthesizer. There is no build step. Keep the [published copy](../../docs/flutter-beats/index.html) and the download ZIP in sync when updating it.
