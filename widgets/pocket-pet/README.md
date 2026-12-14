# Pocket Pet

A pastel 3D handheld with a winged bunny, a butterfly charm, and a pixel meadow mini-game. Collect coins and hearts, change the sky, and work through nine speed levels. The LCD clock follows your device’s local time.

[Play the interactive demo](https://vaishnavi-ctrl-jpg.github.io/WIDGETS-/pocket-pet/) · [Download Pocket Pet ZIP](downloads/Pocket-Pet.zip?raw=true) · [Browse source](source/)

## Download and open

1. Download **Pocket-Pet.zip** from the link above.
2. On Windows, right-click the downloaded ZIP and select **Extract All…**. On macOS, double-click it to extract.
3. Open the extracted folder and double-click **index.html**. If it doesn’t open in a browser, right-click it and choose **Open with → Microsoft Edge** or **Google Chrome**.
4. Click **START** or press **Enter** to begin. Keep **SFX: ON** if you want sound.

This is a browser widget, not a Rainmeter skin. It runs offline once extracted. No account or installation is required.

## Controls

| Console | Keyboard | What it does |
| --- | --- | --- |
| START | Enter | Start or stop the mini-game |
| SELECT | Shift | Cycle levels 1–9; higher levels are faster |
| D-pad ↑ / ↓ | Up / Down | Move the bunny up or down |
| A / B | Z / X | Move the bunny right or left |
| D-pad ← / → | Left / Right | Change the sky color |
| SFX | Click the switch | Mute or unmute the button and pickup sounds |

Coins give 1 point and hearts give 2. Both indicator lights flash yellow when you press a control. Move the pointer around the console to tilt it.

## Source and credits

- `source/index.html`: preview layout and local fonts.
- `source/pet.js`: console meshes, pixel art, game and sound effects.
- `source/software.js`: rendering fallback when WebGL is unavailable.
- Three.js r128 is bundled under the [MIT license](source/Three.js-LICENSE.txt). The [Silkscreen](source/Silkscreen-OFL.txt) and [VT323](source/VT323-OFL.txt) fonts are bundled under the SIL Open Font License.
