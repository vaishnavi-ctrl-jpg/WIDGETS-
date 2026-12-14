# Pocket Pet Rainmeter source

The desktop edition uses Rainmeter's built-in Lua scripting and meters. No separate application, network connection, or custom DLL is used. The installer includes all its art, font, and short WAV sounds. The animated LCD and click controls are native to the skin; the shell is a front-view render. The browser edition separately supports keyboard controls and pointer tilt.

- `Pet.lua`: desktop state, input, scoring, animation, clock, and sounds.
- `render-assets.cjs`: renders the shell and pixel assets from the browser edition.
- `build-native.py`: generates the Rainmeter layouts, sounds, and installer.
- `test-pet.lua`: a Lua simulation of the Rainmeter inputs and meter calls.

## Rebuild

1. In a build folder, put these files alongside a new `PocketPet/@Resources/Fonts/` folder. Copy `Pet.lua` into `PocketPet/@Resources/`.
2. Copy the official [VT323 Regular TTF](https://github.com/google/fonts/tree/main/ofl/vt323) to `PocketPet/@Resources/Fonts/VT323.ttf`, and [its license](../source/VT323-OFL.txt) to `PocketPet/@Resources/VT323-OFL.txt`.
3. Install `@napi-rs/canvas@0.1.80` for Node and Pillow for Python in your build environment.
4. Run `node render-assets.cjs /path/to/widgets/pocket-pet/source` and then `python build-native.py`. Run the asset renderer again before rebuilding to start from the uncropped images.
5. Run `lua test-pet.lua`. Then install the resulting `Pocket-Pet.rmskin` on Windows and test the visible controls.

The source test does not replace a Windows Rainmeter smoke test.
