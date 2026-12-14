
    /**
     * Pocket Pet 1:1 Interactive 3D & Pixel-Art Widget
     * - Combines a Three.js 3D beveled warm blush-pink handheld shell, 3D beaded butterfly charm,
     *   rim/specular lighting, and pointer parallax tilt with an ultra-crisp offscreen pixel-art
     *   canvas texture mapped directly onto the screen.
     * - Supports direct raycast clicking on the D-pad (Up/Down/Left/Right), A, B, START, SELECT,
     *   and keyboard controls.
     */
    (function () {
      const stageEl = document.getElementById('app-stage');
      const canvasEl = document.getElementById('three-canvas');
      const soundBtn = document.getElementById('sound-toggle');

      // =========================================================================
      // 1. SYNTHESIZED RETRO CHIME AUDIO (Web Audio API)
      // =========================================================================
      let audioCtx = null;
      let sfxEnabled = true;
      let indicatorsUntil = 0;
      function signalInput(){indicatorsUntil=performance.now()+280;}
      let audioBus = null, analyser = null;
      const samples = new Float32Array(512);
      soundBtn.setAttribute('aria-pressed','true');
      function inspectSound(){
        if(!analyser)return;
        analyser.getFloatTimeDomainData(samples);
        const peak=samples.reduce((max,sample)=>Math.max(max,Math.abs(sample)),0);
        soundBtn.dataset.audioState=audioCtx.state;
        if(peak>.0005){
          soundBtn.dataset.lastPeak=peak.toFixed(4);
          soundBtn.dataset.heard=String((Number(soundBtn.dataset.heard)||0)+1);
        }
      }

      soundBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        signalInput();
        sfxEnabled = !sfxEnabled;
        soundBtn.setAttribute('aria-pressed',String(sfxEnabled));
        if(audioBus)audioBus.gain.value = sfxEnabled ? 1 : 0;
        soundBtn.textContent = sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
        if (sfxEnabled) {
          ensureAudioContext();
          playRetroTone(660, 0.08, 'square', 0.04);
        }
      });

      function ensureAudioContext() {
        try {
          if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
              audioCtx = new AudioContextClass();
              audioBus = audioCtx.createGain();
              analyser = audioCtx.createAnalyser();
              analyser.fftSize = samples.length;
              audioBus.connect(analyser);
              analyser.connect(audioCtx.destination);
            }
          }
          if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(()=>{});
          }
        } catch (err) {
          // Audio context blocked or unsupported; fail gracefully
        }
      }

      function playRetroTone(freq, duration = 0.09, type = 'triangle', volume = 0.05, delay = 0) {
        if (!sfxEnabled) return;
        try {
          ensureAudioContext();
          if (!audioCtx) return;

          const now = audioCtx.currentTime + delay;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();

          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + duration * 0.7);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(volume, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

          osc.connect(gain);
          gain.connect(audioBus);

          osc.start(now);
          osc.stop(now + duration + 0.01);
        } catch (err) {
          // Ignore audio synthesis errors
        }
      }

      function playCuteArpeggio() {
        if (!sfxEnabled) return;
        const notes = [587.33, 783.99, 987.77, 1174.66];
        notes.forEach((n, idx) => {
          setTimeout(() => playRetroTone(n, 0.075, 'triangle', 0.045), idx * 55);
        });
      }

      // =========================================================================
      // 2. PIXEL-ART SCREEN RENDERER (Offscreen Pixel Grid -> Three.js CanvasTexture)
      // =========================================================================
      const PX_W = 160;
      const PX_H = 120;

      const pixelCanvas = document.createElement('canvas');
      pixelCanvas.width = PX_W;
      pixelCanvas.height = PX_H;
      const pCtx = pixelCanvas.getContext('2d', { alpha: false });
      pCtx.imageSmoothingEnabled = false;

      // Widget interactive state
      const petState = {
        hearts: 3,
        level: 4,
        statusIndex: 0,
        statuses: [
          'Happy & Cozy!',
          'Fluttering Joy!',
          'Sweet Meadow!',
          'Cozy & Loved!'
        ],
        timeText: '',
        x: 80, y: 92, game: false, score: 0, drops: [], sparks: [], spawnIn: 0, nextHeart: false,
        bunnyHop: 0,
        bunnyHopVel: 0,
        blinkTimer: 0,
        isBlinking: false,
        heartPulse: 0,
        wingFlutter: 0,
        moodShift: 0
      };

      function pxRect(x, y, w, h, color) {
        pCtx.fillStyle = color;
        pCtx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      }

      function pxDot(x, y, color) {
        pCtx.fillStyle = color;
        pCtx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }

      // 5x7 crisp pixel bitmap font
      const PIXEL_FONT_5X7 = {
        ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
        '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
        '&': ['01100', '10010', '01100', '10100', '10010', '10010', '01101'],
        ',': ['00000', '00000', '00000', '00000', '00000', '00110', '01100'],
        '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
        '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
        ':': ['00000', '00110', '00110', '00000', '00110', '00110', '00000'],
        '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
        '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
        '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
        '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
        '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
        '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
        '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
        '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
        '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
        '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
        'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
        'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
        'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
        'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
        'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
        'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
        'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
        'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
        'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
        'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
        'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
        'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
        'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
        'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
        'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
        'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
        'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
        'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
        'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
        'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
        'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
        'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
        'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
        'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
        'a': ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
        'c': ['00000', '00000', '01110', '10001', '10000', '10001', '01110'],
        'd': ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
        'e': ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
        'g': ['00000', '01111', '10001', '10001', '01111', '00001', '01110'],
        'h': ['10000', '10000', '11110', '10001', '10001', '10001', '10001'],
        'i': ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
        'l': ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
        'm': ['00000', '00000', '11010', '10101', '10101', '10001', '10001'],
        'n': ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
        'o': ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
        'p': ['00000', '00000', '11110', '10001', '11110', '10000', '10000'],
        'r': ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
        's': ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
        't': ['00100', '00100', '01110', '00100', '00100', '00101', '00010'],
        'u': ['00000', '00000', '10001', '10001', '10001', '10011', '01101'],
        'v': ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
        'w': ['00000', '00000', '10001', '10001', '10101', '11011', '10001'],
        'y': ['00000', '00000', '10001', '10001', '01111', '00001', '01110'],
        'z': ['00000', '00000', '11111', '00010', '00100', '01000', '11111']
      };

      function drawPixelText(text, x, y, color, scale = 1) {
        let cursorX = Math.round(x);
        const startY = Math.round(y);
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          const glyph = PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[ch.toUpperCase()] || PIXEL_FONT_5X7[' '];
          for (let row = 0; row < 7; row++) {
            const line = glyph[row];
            for (let col = 0; col < 5; col++) {
              if (line[col] === '1') {
                pxRect(
                  cursorX + col * scale,
                  startY + row * scale,
                  scale,
                  scale,
                  color
                );
              }
            }
          }
          cursorX += (5 + 1) * scale;
        }
      }

      // Draw a cute pixel heart (9x8) matching the reference
      function drawPixelHeart(x, y, active = true, pulseScale = 0) {
        const outline = '#965669';
        const fill = active ? '#eb869d' : '#e6d2c3';
        const hi = active ? '#ffd3df' : '#f3e5d8';
        const ox = Math.round(x);
        const oy = Math.round(y - pulseScale);

        const shape = [
          '.OO...OO.',
          'OXXO.OXXO',
          'OXHXXXHXO',
          'OXXXXXXXO',
          '.OXXXXXO.',
          '..OXXXO..',
          '...OXO...',
          '....O....'
        ];

        for (let r = 0; r < shape.length; r++) {
          for (let c = 0; c < shape[r].length; c++) {
            const ch = shape[r][c];
            if (ch === 'O') pxDot(ox + c, oy + r, outline);
            else if (ch === 'X') pxDot(ox + c, oy + r, fill);
            else if (ch === 'H') pxDot(ox + c, oy + r, hi);
          }
        }
      }

      // Draw tiny flying pixel butterfly in sky
      function drawTinyButterfly(x, y, wingMain, wingShade, outline, flutterPhase = 0) {
        const bx = Math.round(x);
        const by = Math.round(y + Math.sin(flutterPhase) * 1.2);
        const flap = Math.sin(flutterPhase * 2.2) > 0 ? 0 : 1;

        // Left wing
        pxRect(bx - 4 + flap, by - 3, 3 - flap, 3, outline);
        pxRect(bx - 3 + flap, by - 2, 2 - flap, 2, wingMain);
        pxRect(bx - 3 + flap, by + 1, 2 - flap, 2, wingShade);
        // Right wing
        pxRect(bx + 2, by - 3, 3 - flap, 3, outline);
        pxRect(bx + 2, by - 2, 2 - flap, 2, wingMain);
        pxRect(bx + 2, by + 1, 2 - flap, 2, wingShade);
        // Body
        pxRect(bx, by - 2, 1, 5, outline);
      }

      // Draw a pixel flower with detailed petals & foliage
      function drawPixelFlower(x, y, petalColor, outlineColor = '#9b6477', centerColor = '#ffe47a', isTulip = false) {
        const bx = Math.round(x);
        const by = Math.round(y);

        // Stem & leaves
        pxRect(bx + 3, by + 6, 2, 7, '#6fa66f');
        pxRect(bx + 1, by + 8, 2, 3, '#88bf85');
        pxRect(bx + 5, by + 9, 2, 3, '#88bf85');
        pxDot(bx + 1, by + 7, '#6fa66f');
        pxDot(bx + 6, by + 8, '#6fa66f');

        if (isTulip) {
          pxRect(bx + 1, by + 1, 6, 5, outlineColor);
          pxRect(bx + 2, by + 1, 4, 4, petalColor);
          pxDot(bx + 2, by, outlineColor);
          pxDot(bx + 5, by, outlineColor);
          pxDot(bx + 3, by + 2, '#fff5f7');
        } else {
          pxRect(bx + 2, by, 4, 7, outlineColor);
          pxRect(bx, by + 2, 8, 4, outlineColor);
          pxRect(bx + 1, by + 1, 6, 5, outlineColor);
          pxRect(bx + 2, by + 1, 4, 5, petalColor);
          pxRect(bx + 1, by + 2, 6, 3, petalColor);
          pxRect(bx + 3, by + 3, 2, 2, centerColor);
        }
      }

      // Draw central fairy/winged bunny sitting in the meadow matching reference pixel art
      function drawWingedBunny(cx, baseY, timeSec) {
        const hop = Math.round(petState.bunnyHop);
        const x = Math.round(cx);
        const y = Math.round(baseY - hop);

        const outline = '#8c5163';
        const furLight = '#fdf2f1';
        const furPink = '#f5c6d0';
        const wingPink = '#f29ab1';
        const wingGold = '#fbe09c';
        const wingCream = '#fff4de';

        const flap = Math.sin(timeSec * 6.2) * 1.1;
        const wOff = Math.round(flap);

        // --- Upper Butterfly Wings (left & right) ---
        // Left upper wing
        pxRect(x - 23, y - 16 + wOff, 14, 13, outline);
        pxRect(x - 22, y - 15 + wOff, 12, 11, wingPink);
        pxRect(x - 20, y - 13 + wOff, 9, 8, wingGold);
        pxRect(x - 18, y - 11 + wOff, 5, 5, wingCream);
        pxDot(x - 20, y - 14 + wOff, '#ffffff');

        // Right upper wing
        pxRect(x + 9, y - 16 + wOff, 14, 13, outline);
        pxRect(x + 10, y - 15 + wOff, 12, 11, wingPink);
        pxRect(x + 11, y - 13 + wOff, 9, 8, wingGold);
        pxRect(x + 13, y - 11 + wOff, 5, 5, wingCream);
        pxDot(x + 19, y - 14 + wOff, '#ffffff');

        // --- Lower Butterfly Wings (left & right) ---
        // Left lower wing
        pxRect(x - 20, y - 2 - wOff, 12, 11, outline);
        pxRect(x - 19, y - 1 - wOff, 10, 9, wingPink);
        pxRect(x - 17, y + 1 - wOff, 7, 6, wingGold);
        pxRect(x - 15, y + 2 - wOff, 4, 3, wingCream);

        // Right lower wing
        pxRect(x + 8, y - 2 - wOff, 12, 11, outline);
        pxRect(x + 9, y - 1 - wOff, 10, 9, wingPink);
        pxRect(x + 10, y + 1 - wOff, 7, 6, wingGold);
        pxRect(x + 11, y + 2 - wOff, 4, 3, wingCream);

        // --- Bunny Ears ---
        // Left ear
        pxRect(x - 10, y - 24, 6, 12, outline);
        pxRect(x - 9, y - 23, 4, 10, furLight);
        pxRect(x - 8, y - 21, 2, 7, '#f29cb0');

        // Right ear
        pxRect(x + 4, y - 24, 6, 12, outline);
        pxRect(x + 5, y - 23, 4, 10, furLight);
        pxRect(x + 6, y - 21, 2, 7, '#f29cb0');

        // --- Bunny Head ---
        pxRect(x - 11, y - 13, 22, 14, outline);
        pxRect(x - 12, y - 11, 24, 10, outline);
        pxRect(x - 10, y - 12, 20, 12, furLight);
        pxRect(x - 11, y - 10, 22, 8, furLight);
        // Subtle soft shading on cheeks/chin
        pxRect(x - 10, y - 2, 20, 2, furPink);

        // Eyes (dark expressive eyes or cute happy blink)
        if (petState.isBlinking) {
          pxRect(x - 7, y - 7, 3, 1, outline);
          pxRect(x + 4, y - 7, 3, 1, outline);
        } else {
          pxRect(x - 7, y - 8, 2, 3, '#542c39');
          pxDot(x - 7, y - 8, '#ffffff');
          pxRect(x + 5, y - 8, 2, 3, '#542c39');
          pxDot(x + 5, y - 8, '#ffffff');
        }

        // Rosy blush cheeks
        pxRect(x - 9, y - 5, 3, 2, '#f59ab0');
        pxRect(x + 6, y - 5, 3, 2, '#f59ab0');

        // Cute tiny 'w' mouth
        pxDot(x - 2, y - 5, outline);
        pxDot(x - 1, y - 4, outline);
        pxDot(x, y - 5, outline);
        pxDot(x + 1, y - 4, outline);
        pxDot(x + 2, y - 5, outline);

        // --- Bunny Sitting Torso & Paws ---
        pxRect(x - 9, y + 1, 18, 11, outline);
        pxRect(x - 10, y + 3, 20, 7, outline);
        pxRect(x - 8, y + 1, 16, 10, furLight);
        pxRect(x - 9, y + 3, 18, 6, furLight);
        pxRect(x - 5, y + 3, 10, 6, '#fff8f7');

        // Front arms / paws
        pxRect(x - 6, y + 3, 4, 5, outline);
        pxRect(x - 5, y + 3, 2, 4, furLight);
        pxRect(x + 2, y + 3, 4, 5, outline);
        pxRect(x + 3, y + 3, 2, 4, furLight);

        // Sitting feet
        pxRect(x - 11, y + 8, 6, 5, outline);
        pxRect(x - 10, y + 9, 4, 3, furPink);
        pxRect(x + 5, y + 8, 6, 5, outline);
        pxRect(x + 6, y + 9, 4, 3, furPink);
      }

      // Render complete 160x120 pixel scene matching the reference screen layout 1:1
      function renderPixelScreen(timeSec) {
        // 1. Top pink header bar inside the LCD ("12:34 PM" on right)
        const topPinkH = 12;
        pxRect(0, 0, PX_W, topPinkH, '#d47189');
        pxRect(0, topPinkH - 1, PX_W, 1, '#b8576f');
        drawPixelText(petState.timeText, PX_W-4-petState.timeText.length*6, 3, '#fff9fb', 1);

        // 2. Cream status card box with soft pink outline
        const cardY = topPinkH;
        const cardH = 22;
        pxRect(0, cardY, PX_W, cardH, '#f5ebd1');
        pxRect(2, cardY + 1, PX_W - 4, 1, '#cf94a3');
        pxRect(2, cardY + cardH - 2, PX_W - 4, 1, '#cf94a3');
        pxRect(2, cardY + 1, 1, cardH - 2, '#cf94a3');
        pxRect(PX_W - 3, cardY + 1, 1, cardH - 2, '#cf94a3');

        // Three pixel hearts top-left
        const pulse = Math.sin(petState.heartPulse * Math.PI) * 1.2;
        for (let i = 0; i < 3; i++) {
          drawPixelHeart(7 + i * 11, cardY + 3, i < petState.hearts, i === petState.hearts - 1 ? pulse : 0);
        }

        // "Lv. 4" below hearts
        drawPixelText(`Lv. ${petState.level}`, 7, cardY + 13, '#733b4c', 1);

        // "Happy & Cozy!" right-aligned in the card
        const statusStr = petState.game ? `PLAY! PTS:${petState.score}` : petState.statuses[petState.statusIndex];
        drawPixelText(statusStr, PX_W - 8 - statusStr.length * 6, cardY + 8, '#6e3648', 1);

        // 3. Warm cream sky & lush green meadow
        const sceneTop = cardY + cardH;
        const skyColor = petState.moodShift === 1 ? '#f5e4b8' : (petState.moodShift === 2 ? '#f7d2de' : '#f2e4bf');
        pxRect(0, sceneTop, PX_W, 38, skyColor);

        // Tiny ambient sparkles in sky
        const sparklePositions = [
          [14, sceneTop + 7],
          [48, sceneTop + 4],
          [116, sceneTop + 17],
          [144, sceneTop + 6]
        ];
        sparklePositions.forEach(([sx, sy], idx) => {
          const twinkle = Math.sin(timeSec * 3.5 + idx) > 0;
          pxDot(sx, sy, twinkle ? '#f2c6a0' : '#f7dec2');
          if (twinkle) {
            pxDot(sx - 1, sy, '#faead6');
            pxDot(sx + 1, sy, '#faead6');
            pxDot(sx, sy - 1, '#faead6');
            pxDot(sx, sy + 1, '#faead6');
          }
        });

        // Two fluttering pixel butterflies in the upper meadow sky
        drawTinyButterfly(30, sceneTop + 13, '#e3a5e8', '#c683cf', '#8c5385', timeSec * 2.4);
        drawTinyButterfly(129, sceneTop + 10, '#f5b28e', '#e3906b', '#96574c', timeSec * 2.8 + 1.4);

        // Distant soft sage-green bush silhouettes
        const bushTop = sceneTop + 26;
        pxRect(0, bushTop + 6, PX_W, 24, '#b8d4a8');
        const bushMounds = [
          [0, bushTop + 2, 18, 10],
          [15, bushTop - 1, 22, 12],
          [34, bushTop + 3, 20, 10],
          [104, bushTop + 2, 22, 11],
          [123, bushTop - 2, 24, 13],
          [143, bushTop + 2, 18, 11]
        ];
        bushMounds.forEach(([bx, by, bw, bh]) => {
          pxRect(bx, by, bw, bh, '#b8d4a8');
          pxRect(bx + 2, by + 2, bw - 4, bh - 2, '#a7c797');
        });

        // Foreground grass meadow
        const grassTop = sceneTop + 42;
        pxRect(0, grassTop, PX_W, PX_H - grassTop, '#9cc48a');
        pxRect(0, grassTop, PX_W, 3, '#add19b');
        pxRect(0, PX_H - 6, PX_W, 6, '#8ab579');

        // Grass tufts & tiny white daisies
        const grassTufts = [
          [6, grassTop + 18], [24, grassTop + 26], [42, grassTop + 32],
          [64, grassTop + 34], [96, grassTop + 35], [118, grassTop + 29],
          [142, grassTop + 22], [151, grassTop + 34]
        ];
        grassTufts.forEach(([gx, gy]) => {
          pxRect(gx, gy, 3, 1, '#7ea86e');
          pxDot(gx + 1, gy - 1, '#7ea86e');
        });

        // Tiny white meadow daisies
        const miniDaisies = [
          [22, grassTop + 2], [44, grassTop + 15], [107, grassTop + 32], [148, grassTop + 7]
        ];
        miniDaisies.forEach(([dx, dy]) => {
          pxDot(dx, dy - 1, '#ffffff');
          pxDot(dx - 1, dy, '#ffffff');
          pxDot(dx + 1, dy, '#ffffff');
          pxDot(dx, dy + 1, '#ffffff');
          pxDot(dx, dy, '#ffd966');
        });

        // Foreground & mid-ground pixel flowers matching reference layout
        drawPixelFlower(14, grassTop - 5, '#df9be0', '#8c5385', '#ffe47a', false);
        drawPixelFlower(6, grassTop + 12, '#f295ab', '#8f5265', '#ffe47a', false);
        drawPixelFlower(28, grassTop + 16, '#f49eb3', '#8f5265', '#ffe47a', false);

        drawPixelFlower(129, grassTop - 4, '#f0a69e', '#8f5265', '#ffe47a', true);
        drawPixelFlower(114, grassTop + 12, '#f295ab', '#8f5265', '#ffe47a', false);
        drawPixelFlower(134, grassTop + 15, '#f7cad4', '#8f5265', '#ffe47a', false);

        const dx=petState.x;
        pxRect(dx-14,grassTop+28,28,2,'#83ad73');
        pxRect(dx-10,grassTop+29,20,1,'#77a167');
        if(petState.game)drawCollectibles();
        drawWingedBunny(dx,petState.y,timeSec);
      }

      // Create Three.js texture from pixelCanvas
      const screenTexture = new THREE.CanvasTexture(pixelCanvas);
      // The canvas palette is already sRGB. Decode it before WebGL output encoding.
      screenTexture.encoding = THREE.sRGBEncoding;
      screenTexture.magFilter = THREE.NearestFilter;
      screenTexture.minFilter = THREE.NearestFilter;
      screenTexture.generateMipmaps = false;

      // =========================================================================
      // 3. THREE.JS 3D SCENE SETUP (1:1 Match to Reference Handheld & Butterfly Charm)
      // =========================================================================
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000000);

      const camera = new THREE.PerspectiveCamera(
        32,
        window.innerWidth / window.innerHeight,
        0.1,
        100
      );
      camera.position.set(0, 0.05, 11.2);

      const nativeCanvas = document.createElement('canvas');
      let renderer;
      if (nativeCanvas.getContext('webgl2') || nativeCanvas.getContext('webgl')) {
        try { renderer = new THREE.WebGLRenderer({canvas:canvasEl, antialias:true}); }
        catch { /* This preview uses the same scene in a CPU renderer if needed. */ }
      }
      renderer ||= new PocketSoftwareRenderer(canvasEl);
      canvasEl.dataset.renderMode = renderer instanceof PocketSoftwareRenderer ? 'software' : 'webgl';
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding;

      // Studio soft-box lighting to match the molded plastic shading in the reference pic
      const ambientLight = new THREE.AmbientLight(0xf5dce0, 0.78);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xfff2f4, 0.52);
      keyLight.position.set(-2.6, 5.0, 8.0);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xe6bcc6, 0.24);
      fillLight.position.set(3.8, -3.2, 5.0);
      fillLight.castShadow = false;
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xd996a6, 0.30);
      rimLight.position.set(0, 2.5, -5.0);
      scene.add(rimLight);

      const consoleGroup = new THREE.Group();
      scene.add(consoleGroup);

      // Darker, richer rose-pink & warm cream plastic materials
      const shellPinkMat = new THREE.MeshStandardMaterial({
        color: 0xe39eab,
        roughness: 0.46,
        metalness: 0.02
      });

      const shellGrooveMat = new THREE.MeshStandardMaterial({
        color: 0xa6586b,
        roughness: 0.58,
        metalness: 0.02
      });

      const shellRidgeMat = new THREE.MeshStandardMaterial({
        color: 0xcf7c8e,
        roughness: 0.50,
        metalness: 0.02
      });

      const bezelOuterMat = new THREE.MeshStandardMaterial({
        color: 0xd98a9b,
        roughness: 0.44,
        metalness: 0.02
      });

      const bezelInnerMat = new THREE.MeshStandardMaterial({
        color: 0xbd687b,
        roughness: 0.52,
        metalness: 0.02
      });

      const creamMat = new THREE.MeshStandardMaterial({
        color: 0xebe0cd,
        roughness: 0.40,
        metalness: 0.01
      });

      const creamDetailMat = new THREE.MeshStandardMaterial({
        color: 0xc9b9a3,
        roughness: 0.48,
        metalness: 0.01
      });

      const actionPinkMat = new THREE.MeshStandardMaterial({
        color: 0xd66b83,
        roughness: 0.36,
        metalness: 0.02
      });

      const actionBaseMat = new THREE.MeshStandardMaterial({
        color: 0x99495c,
        roughness: 0.48,
        metalness: 0.02
      });

      // Helper: create smooth rounded rectangle ExtrudeGeometry
      function createRoundedRectGeometry(width, height, radius, depth, bevelSize = 0.05, bevelThickness = 0.05, bevelSegments = 8) {
        const shape = new THREE.Shape();
        const x = -width / 2;
        const y = -height / 2;

        shape.moveTo(x + radius, y);
        shape.lineTo(x + width - radius, y);
        shape.quadraticCurveTo(x + width, y, x + width, y + radius);
        shape.lineTo(x + width, y + height - radius);
        shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        shape.lineTo(x + radius, y + height);
        shape.quadraticCurveTo(x, y + height, x, y + height - radius);
        shape.lineTo(x, y + radius);
        shape.quadraticCurveTo(x, y, x + radius, y);

        const extrudeSettings = {
          depth: depth,
          bevelEnabled: true,
          bevelSegments: bevelSegments,
          steps: 1,
          bevelSize: bevelSize,
          bevelThickness: bevelThickness
        };
        const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
        geom.center();
        return geom;
      }

      // --- A. Main Console Body (Matches the wider squat proportion in reference) ---
      const bodyW = 3.56;
      const bodyH = 4.30;
      const bodyDepth = 0.56;
      const bodyGeom = createRoundedRectGeometry(bodyW, bodyH, 0.42, bodyDepth, 0.075, 0.075, 12);
      const bodyMesh = new THREE.Mesh(bodyGeom, shellPinkMat);
      consoleGroup.add(bodyMesh);

      // Top cartridge cap lip protruding slightly at top center (exact silhouette detail)
      const topCartGeom = createRoundedRectGeometry(2.38, 0.18, 0.06, 0.42, 0.025, 0.025, 6);
      const topCartMesh = new THREE.Mesh(topCartGeom, shellPinkMat);
      topCartMesh.position.set(0, bodyH / 2 + 0.075, -0.02);
      consoleGroup.add(topCartMesh);

      // Vertical seam notch on top cartridge cap
      const topCartNotch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.14, 0.44), shellGrooveMat);
      topCartNotch.position.set(0.56, bodyH / 2 + 0.075, -0.02);
      consoleGroup.add(topCartNotch);

      // Horizontal molded seam line across the top shoulders
      const topSeamY = 1.94;
      const topSeamMesh = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW + 0.08, 0.024, bodyDepth + 0.09),
        shellGrooveMat
      );
      topSeamMesh.position.set(0, topSeamY, 0);
      consoleGroup.add(topSeamMesh);

      // Left & right vertical hinge notches above the top seam
      [-1.40, 1.40].forEach((nx) => {
        const notch = new THREE.Mesh(
          new THREE.BoxGeometry(0.026, 0.24, bodyDepth + 0.095),
          shellGrooveMat
        );
        notch.position.set(nx, topSeamY + 0.12, 0);
        consoleGroup.add(notch);
      });

      // Right-side tactile power/volume slider bump
      const sideSwitchGeom = createRoundedRectGeometry(0.10, 0.34, 0.03, 0.24, 0.02, 0.02, 6);
      const sideSwitch = new THREE.Mesh(sideSwitchGeom, shellRidgeMat);
      sideSwitch.position.set(bodyW / 2 + 0.065, 1.15, 0.02);
      consoleGroup.add(sideSwitch);

      // Left-side charm loop eyelet ring
      const loopTorus = new THREE.Mesh(
        new THREE.TorusGeometry(0.145, 0.048, 16, 32),
        shellPinkMat
      );
      loopTorus.position.set(-bodyW / 2 - 0.03, 1.56, 0.04);
      consoleGroup.add(loopTorus);

      // --- B. Embossed Header ("★ POCKET PET ★" + Butterfly & Sparkle Icons) ---
      const headerCanvas = document.createElement('canvas');
      headerCanvas.width = 640;
      headerCanvas.height = 80;
      const hCtx = headerCanvas.getContext('2d');
      hCtx.clearRect(0, 0, 640, 80);

      hCtx.font = 'bold 31px "Silkscreen", monospace';
      hCtx.textAlign = 'center';
      hCtx.textBaseline = 'middle';

      // Bottom light bevel highlight
      hCtx.fillStyle = 'rgba(255, 232, 237, 0.72)';
      hCtx.fillText('★ POCKET PET ★', 320, 44);
      // Top recessed shadow edge
      hCtx.fillStyle = '#c594a1';
      hCtx.fillText('★ POCKET PET ★', 320, 41);
      // Main embossed face
      hCtx.fillStyle = '#e2afbf';
      hCtx.fillText('★ POCKET PET ★', 320, 42.5);

      // Left cute outline butterfly icon
      function drawHeaderOutlineButterfly(cx, cy, tilt = -0.18) {
        hCtx.save();
        hCtx.translate(cx, cy);
        hCtx.rotate(tilt);
        hCtx.lineWidth = 3;
        hCtx.strokeStyle = '#c87e90';
        hCtx.fillStyle = '#fae1ab';

        // Left wings
        hCtx.beginPath();
        hCtx.ellipse(-10, -5, 10, 7, -0.35, 0, Math.PI * 2);
        hCtx.fill();
        hCtx.stroke();
        hCtx.beginPath();
        hCtx.ellipse(-8, 6, 7, 5.5, 0.3, 0, Math.PI * 2);
        hCtx.fill();
        hCtx.stroke();

        // Right wings
        hCtx.beginPath();
        hCtx.ellipse(10, -5, 10, 7, 0.35, 0, Math.PI * 2);
        hCtx.fill();
        hCtx.stroke();
        hCtx.beginPath();
        hCtx.ellipse(8, 6, 7, 5.5, -0.3, 0, Math.PI * 2);
        hCtx.fill();
        hCtx.stroke();

        // Body
        hCtx.fillStyle = '#e2afbf';
        hCtx.fillRect(-2, -10, 4, 20);
        hCtx.restore();
      }
      drawHeaderOutlineButterfly(68, 41, -0.18);

      // Right matching outline butterfly icon (mirrored tilt)
      drawHeaderOutlineButterfly(572, 41, 0.18);

      const headerTex = new THREE.CanvasTexture(headerCanvas);
      const headerMat = new THREE.MeshBasicMaterial({
        map: headerTex,
        transparent: true,
        depthWrite: false
      });
      const headerPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.04, 0.38), headerMat);
      headerPlane.position.set(0, 1.71, 0.362);
      consoleGroup.add(headerPlane);

      // --- C. Screen Bezel & Glossy LCD Display ---
      const bezelCenterY = 0.36;
      const outerBezelW = 3.04;
      const outerBezelH = 2.28;
      const outerBezelGeom = createRoundedRectGeometry(outerBezelW, outerBezelH, 0.24, 0.055, 0.025, 0.025, 10);
      const outerBezelMesh = new THREE.Mesh(outerBezelGeom, bezelOuterMat);
      outerBezelMesh.position.set(0, bezelCenterY, 0.345);
      consoleGroup.add(outerBezelMesh);

      // Recessed inner screen frame
      const screenW = 2.62;
      const screenH = 1.94;
      const innerRimGeom = createRoundedRectGeometry(screenW + 0.09, screenH + 0.09, 0.07, 0.03, 0.012, 0.012, 6);
      const innerRimMesh = new THREE.Mesh(innerRimGeom, bezelInnerMat);
      innerRimMesh.position.set(0, bezelCenterY + 0.02, 0.372);
      consoleGroup.add(innerRimMesh);

      // Crisp Pixel-Art Screen Plane
      const screenGeom = new THREE.PlaneGeometry(screenW, screenH);
      const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture });
      const screenMesh = new THREE.Mesh(screenGeom, screenMat);
      screenMesh.position.set(0, bezelCenterY + 0.02, 0.401);
      consoleGroup.add(screenMesh);

      // Subtle diagonal glass glare overlay across upper-left of LCD (matching reference reflection)
      const glareCanvas = document.createElement('canvas');
      glareCanvas.width = 256;
      glareCanvas.height = 192;
      const gCtx = glareCanvas.getContext('2d');
      const glareGrad = gCtx.createLinearGradient(0, 0, 160, 150);
      glareGrad.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
      glareGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.035)');
      glareGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
      gCtx.fillStyle = glareGrad;
      gCtx.beginPath();
      gCtx.moveTo(0, 0);
      gCtx.lineTo(132, 0);
      gCtx.lineTo(58, 192);
      gCtx.lineTo(0, 192);
      gCtx.closePath();
      gCtx.fill();

      const glareTex = new THREE.CanvasTexture(glareCanvas);
      const glareMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(screenW, screenH),
        new THREE.MeshBasicMaterial({ map: glareTex, transparent: true, depthWrite: false })
      );
      glareMesh.position.set(0, bezelCenterY + 0.02, 0.405);
      consoleGroup.add(glareMesh);

      // --- D. Mid Indicators (Recessed Pink LED, Twin Embossed Bars, Warm Amber LED) ---
      const socketLeft = new THREE.Mesh(
        new THREE.RingGeometry(0.095, 0.135, 24),
        new THREE.MeshBasicMaterial({ color: 0xc97b8e })
      );
      socketLeft.position.set(-0.62, -1.24, 0.365);
      consoleGroup.add(socketLeft);

      const indicatorMaterial = new THREE.MeshStandardMaterial({
        color: 0xfac86b,
        emissive: 0xf09c2e,
        emissiveIntensity: 0.78,
        roughness: 0.24
      });
      const indicatorRestMaterial = new THREE.MeshStandardMaterial({
        color: 0xd9c5ac, emissive: 0x302519, emissiveIntensity: 0.04, roughness: 0.30
      });
      const leftLed = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 18), indicatorMaterial);
      leftLed.position.set(-0.62, -1.24, 0.365);
      consoleGroup.add(leftLed);

      // Twin rounded horizontal molded ridges between LEDs
      const bar1Geom = createRoundedRectGeometry(0.42, 0.048, 0.022, 0.03, 0.008, 0.008, 6);
      const bar1 = new THREE.Mesh(bar1Geom, shellRidgeMat);
      bar1.position.set(0, -1.19, 0.365);
      consoleGroup.add(bar1);

      const bar2 = new THREE.Mesh(bar1Geom, shellRidgeMat);
      bar2.position.set(0, -1.29, 0.365);
      consoleGroup.add(bar2);

      const socketRight = new THREE.Mesh(
        new THREE.RingGeometry(0.095, 0.135, 24),
        new THREE.MeshBasicMaterial({ color: 0xc97b8e })
      );
      socketRight.position.set(0.62, -1.24, 0.365);
      consoleGroup.add(socketRight);


      const rightLed = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 18), indicatorMaterial);
      rightLed.position.set(0.62, -1.24, 0.365);
      consoleGroup.add(rightLed);

      // --- E. Creamy-White Cross D-Pad with Recessed Cross Well & Embossed Triangles ---
      const dpadGroup = new THREE.Group();
      const dpadX = -1.16;
      const dpadY = -1.62;
      dpadGroup.position.set(dpadX, dpadY, 0.37);
      consoleGroup.add(dpadGroup);

      // Recessed cross socket around D-pad
      const wellH = new THREE.Mesh(
        createRoundedRectGeometry(0.96, 0.36, 0.06, 0.02, 0.01, 0.01, 4),
        shellGrooveMat
      );
      wellH.position.z = -0.005;
      dpadGroup.add(wellH);

      const wellV = new THREE.Mesh(
        createRoundedRectGeometry(0.36, 0.96, 0.06, 0.02, 0.01, 0.01, 4),
        shellGrooveMat
      );
      wellV.position.z = -0.005;
      dpadGroup.add(wellV);

      // Movable cream D-pad mesh group
      const dpadCapGroup = new THREE.Group();
      dpadCapGroup.position.z = 0.045;
      dpadGroup.add(dpadCapGroup);

      const dpadHoriz = new THREE.Mesh(
        createRoundedRectGeometry(0.86, 0.28, 0.045, 0.08, 0.022, 0.022, 8),
        creamMat
      );
      dpadCapGroup.add(dpadHoriz);

      const dpadVert = new THREE.Mesh(
        createRoundedRectGeometry(0.28, 0.86, 0.045, 0.08, 0.022, 0.022, 8),
        creamMat
      );
      dpadCapGroup.add(dpadVert);

      // Subtle center circular indentation
      const dpadCenterDimple = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.085, 0.02, 20),
        creamDetailMat
      );
      dpadCenterDimple.rotation.x = Math.PI / 2;
      dpadCenterDimple.position.z = 0.055;
      dpadCapGroup.add(dpadCenterDimple);

      // Embossed directional triangles on the 4 D-pad arms
      function createDpadTriangle(rotZ) {
        const triShape = new THREE.Shape();
        triShape.moveTo(0, 0.055);
        triShape.lineTo(-0.048, -0.035);
        triShape.lineTo(0.048, -0.035);
        triShape.closePath();

        const triGeom = new THREE.ExtrudeGeometry(triShape, {
          depth: 0.012,
          bevelEnabled: true,
          bevelSegments: 2,
          bevelSize: 0.004,
          bevelThickness: 0.004
        });
        const triMesh = new THREE.Mesh(triGeom, creamDetailMat);
        triMesh.rotation.z = rotZ;
        return triMesh;
      }

      const triUp = createDpadTriangle(0);
      triUp.position.set(0, 0.29, 0.058);
      dpadCapGroup.add(triUp);

      const triDown = createDpadTriangle(Math.PI);
      triDown.position.set(0, -0.29, 0.058);
      dpadCapGroup.add(triDown);

      const triLeft = createDpadTriangle(Math.PI / 2);
      triLeft.position.set(-0.29, 0, 0.058);
      dpadCapGroup.add(triLeft);

      const triRight = createDpadTriangle(-Math.PI / 2);
      triRight.position.set(0.29, 0, 0.058);
      dpadCapGroup.add(triRight);

      // Invisible hitboxes for D-pad Up, Down, Left, Right
      const interactiveMeshes = [];
      function addHitZone(name, w, h, x, y, z) {
        const hitMesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, 0.25),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.set(x, y, z);
        hitMesh.userData.buttonName = name;
        consoleGroup.add(hitMesh);
        interactiveMeshes.push(hitMesh);
      }

      addHitZone('UP', 0.36, 0.36, dpadX, dpadY + 0.30, 0.44);
      addHitZone('DOWN', 0.36, 0.36, dpadX, dpadY - 0.30, 0.44);
      addHitZone('LEFT', 0.36, 0.36, dpadX - 0.30, dpadY, 0.44);
      addHitZone('RIGHT', 0.36, 0.36, dpadX + 0.30, dpadY, 0.44);

      // --- F. SELECT & START Horizontal Pill Buttons ---
      const pillButtons = {};
      function createPillButton(name, x, y, labelText) {
        const grp = new THREE.Group();
        grp.position.set(x, y, 0.37);

        // Dark recessed socket rim
        const socketGeom = createRoundedRectGeometry(0.38, 0.145, 0.07, 0.03, 0.012, 0.012, 8);
        const socketMesh = new THREE.Mesh(socketGeom, actionBaseMat);
        grp.add(socketMesh);

        // Pink pill cap
        const capGeom = createRoundedRectGeometry(0.33, 0.105, 0.05, 0.06, 0.018, 0.018, 8);
        const capMesh = new THREE.Mesh(capGeom, actionPinkMat);
        capMesh.position.z = 0.035;
        grp.add(capMesh);

        // Label canvas below pill
        const lCanvas = document.createElement('canvas');
        lCanvas.width = 160;
        lCanvas.height = 40;
        const lCtx = lCanvas.getContext('2d');
        lCtx.fillStyle = '#8a4354';
        lCtx.font = 'bold 20px "Silkscreen", monospace';
        lCtx.textAlign = 'center';
        lCtx.textBaseline = 'middle';
        lCtx.fillText(labelText, 80, 20);

        const lTex = new THREE.CanvasTexture(lCanvas);
        const lPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(0.62, 0.155),
          new THREE.MeshBasicMaterial({ map: lTex, transparent: true, depthWrite: false })
        );
        lPlane.position.set(0, -0.175, 0.005);
        grp.add(lPlane);

        consoleGroup.add(grp);
        pillButtons[name] = capMesh;
        addHitZone(name, 0.46, 0.28, x, y, 0.43);
      }

      createPillButton('SELECT', -0.26, -1.92, 'SELECT');
      createPillButton('START', 0.26, -1.92, 'START');

      // --- G. Diagonal B & A Circular Buttons with Dark Recessed Wells ---
      const roundButtons = {};
      function createActionButton(name, x, y, letter) {
        const grp = new THREE.Group();
        grp.position.set(x, y, 0.37);

        // Dark rose recessed socket
        const baseCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.225, 0.235, 0.04, 32),
          actionBaseMat
        );
        baseCyl.rotation.x = Math.PI / 2;
        grp.add(baseCyl);

        // Smooth domed pink button cap
        const capGroup = new THREE.Group();
        capGroup.position.z = 0.032;

        const capCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.195, 0.20, 0.075, 32),
          actionPinkMat
        );
        capCyl.rotation.x = Math.PI / 2;
        capGroup.add(capCyl);

        const capBevel = new THREE.Mesh(
          new THREE.TorusGeometry(0.175, 0.022, 12, 32),
          actionPinkMat
        );
        capBevel.position.z = 0.035;
        capGroup.add(capBevel);

        grp.add(capGroup);

        // Letter label below-right on shell
        const cCanvas = document.createElement('canvas');
        cCanvas.width = 64;
        cCanvas.height = 64;
        const cCtx = cCanvas.getContext('2d');
        cCtx.fillStyle = '#8a4354';
        cCtx.font = 'bold 34px "Silkscreen", monospace';
        cCtx.textAlign = 'center';
        cCtx.textBaseline = 'middle';
        cCtx.fillText(letter, 32, 34);

        const cTex = new THREE.CanvasTexture(cCanvas);
        const cPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(0.28, 0.28),
          new THREE.MeshBasicMaterial({ map: cTex, transparent: true, depthWrite: false })
        );
        cPlane.position.set(0.22, -0.25, 0.005);
        grp.add(cPlane);

        consoleGroup.add(grp);
        roundButtons[name] = capGroup;
        addHitZone(name, 0.50, 0.50, x, y, 0.45);
      }

      createActionButton('B', 0.88, -1.65, 'B');
      createActionButton('A', 1.40, -1.39, 'A');

      // --- H. Four Diagonal Recessed Speaker Slots (Bottom Right) ---
      const speakerGroup = new THREE.Group();
      speakerGroup.position.set(1.36, -1.96, 0.362);
      speakerGroup.rotation.z = 0.54;
      consoleGroup.add(speakerGroup);

      for (let i = 0; i < 4; i++) {
        const slotGeom = createRoundedRectGeometry(0.032, 0.19, 0.015, 0.015, 0.005, 0.005, 6);
        const slotMesh = new THREE.Mesh(slotGeom, shellGrooveMat);
        slotMesh.position.x = (i - 1.5) * 0.095;
        speakerGroup.add(slotMesh);
      }

      // --- I. Hanging Beaded Butterfly Charm on Left Eyelet ---
      const charmPivot = new THREE.Group();
      charmPivot.position.set(-bodyW / 2 - 0.03, 1.50, 0.08);
      consoleGroup.add(charmPivot);

      // Jump ring connector
      const jumpRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.015, 12, 24),
        new THREE.MeshStandardMaterial({ color: 0xe6a1b2, roughness: 0.28, metalness: 0.35 })
      );
      jumpRing.position.set(-0.02, -0.09, 0.02);
      jumpRing.rotation.y = 0.5;
      charmPivot.add(jumpRing);

      // Continuous string/cord connecting eyelet loop through the beads to the butterfly charm
      const stringCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, -0.02, 0.02),
        new THREE.Vector3(-0.06, -0.22, 0.03),
        new THREE.Vector3(-0.12, -0.39, 0.04),
        new THREE.Vector3(-0.18, -0.56, 0.03),
        new THREE.Vector3(-0.24, -0.73, 0.05),
        new THREE.Vector3(-0.30, -0.90, 0.04),
        new THREE.Vector3(-0.35, -1.12, 0.07)
      ]);
      const stringGeom = new THREE.TubeGeometry(stringCurve, 32, 0.014, 10, false);
      const stringMat = new THREE.MeshStandardMaterial({
        color: 0xe8a5b5,
        roughness: 0.32,
        metalness: 0.22
      });
      const stringMesh = new THREE.Mesh(stringGeom, stringMat);
      charmPivot.add(stringMesh);

      // Small clasp ring attaching bottom of string to the butterfly pendant
      const bottomClasp = new THREE.Mesh(
        new THREE.TorusGeometry(0.038, 0.011, 10, 20),
        new THREE.MeshStandardMaterial({ color: 0xe6a1b2, roughness: 0.26, metalness: 0.38 })
      );
      bottomClasp.position.set(-0.35, -1.10, 0.07);
      bottomClasp.rotation.y = 0.35;
      charmPivot.add(bottomClasp);

      // 5 glossy pearl-pink beads hanging diagonally down-left
      const beadColors = [0xd6748b, 0xeddcd9, 0xcf6b83, 0xeddcd9, 0xc9637b];
      const beadPositions = [
        [-0.06, -0.22, 0.03],
        [-0.12, -0.39, 0.04],
        [-0.18, -0.56, 0.03],
        [-0.24, -0.73, 0.05],
        [-0.30, -0.90, 0.04]
      ];
      beadPositions.forEach(([bx, by, bz], idx) => {
        const beadMat = new THREE.MeshStandardMaterial({
          color: beadColors[idx],
          roughness: 0.16,
          metalness: 0.08
        });
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.072, 20, 20), beadMat);
        bead.position.set(bx, by, bz);
        charmPivot.add(bead);
      });

      // Sculpted 3D Butterfly Pendant with White Polka-Dot Wing Texture
      const butterflyPendant = new THREE.Group();
      butterflyPendant.position.set(-0.37, -1.24, 0.08);
      butterflyPendant.rotation.z = -0.26;
      butterflyPendant.rotation.y = 0.18;
      charmPivot.add(butterflyPendant);

      function createButterflyCharmTexture() {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, 256, 256);

        ctx.save();
        ctx.translate(128, 128);

        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.scale(side, 1);

          // Upper wing
          const uGrad = ctx.createRadialGradient(35, -20, 8, 45, -22, 75);
          uGrad.addColorStop(0, '#eba7b5');
          uGrad.addColorStop(0.65, '#cf6b83');
          uGrad.addColorStop(1, '#a64b61');

          ctx.fillStyle = uGrad;
          ctx.strokeStyle = '#f2bcc7';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(4, -6);
          ctx.bezierCurveTo(32, -62, 108, -68, 102, -16);
          ctx.bezierCurveTo(96, 12, 42, 12, 4, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Lower wing
          const lGrad = ctx.createRadialGradient(28, 28, 6, 36, 32, 58);
          lGrad.addColorStop(0, '#eba7b5');
          lGrad.addColorStop(0.7, '#cf6b83');
          lGrad.addColorStop(1, '#a64b61');

          ctx.fillStyle = lGrad;
          ctx.strokeStyle = '#f9d8df';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(4, 2);
          ctx.bezierCurveTo(45, 6, 86, 36, 68, 68);
          ctx.bezierCurveTo(50, 92, 14, 72, 4, 26);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Cute white polka dots & scalloped highlights along wing edges
          ctx.fillStyle = 'rgba(255, 248, 250, 0.85)';
          const dots = [
            [78, -32, 5.5], [86, -16, 5], [76, -2, 4.5],
            [52, -26, 4], [58, 36, 4.5], [52, 54, 4.5], [36, 62, 4]
          ];
          dots.forEach(([dx, dy, r]) => {
            ctx.beginPath();
            ctx.arc(dx, dy, r, 0, Math.PI * 2);
            ctx.fill();
          });

          ctx.restore();
        });

        // Center thorax & head
        ctx.fillStyle = '#da8397';
        ctx.strokeStyle = '#f9d8df';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-7, -26, 14, 58, 7);
        ctx.fill();
        ctx.stroke();

        // Antennae
        ctx.strokeStyle = '#e895a8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-3, -24);
        ctx.quadraticCurveTo(-14, -44, -20, -42);
        ctx.moveTo(3, -24);
        ctx.quadraticCurveTo(14, -44, 20, -42);
        ctx.stroke();

        ctx.restore();
        return new THREE.CanvasTexture(c);
      }

      const charmTex = createButterflyCharmTexture();
      const charmMat = new THREE.MeshStandardMaterial({
        map: charmTex,
        transparent: true,
        alphaTest: 0.15,
        roughness: 0.25,
        metalness: 0.05,
        side: THREE.DoubleSide
      });

      // Layer two close planes for subtle 3D acrylic charm thickness
      const charmFront = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), charmMat);
      charmFront.position.z = 0.015;
      butterflyPendant.add(charmFront);

      const charmBack = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), charmMat);
      charmBack.position.z = -0.015;
      butterflyPendant.add(charmBack);

      // =========================================================================
      // 4. INTERACTIVITY (Raycast Clicks, Touch Taps, Keyboard & Parallax Tilt)
      // =========================================================================
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      let targetRotX = 0;
      let targetRotY = 0;
      let currentRotX = 0;
      let currentRotY = 0;
      let charmVelocity = 0;
      let charmAngle = 0;

      const pressStates = {
        UP: 0,
        DOWN: 0,
        LEFT: 0,
        RIGHT: 0,
        A: 0,
        B: 0,
        START: 0,
        SELECT: 0
      };

      function movePet(dx,dy) {
        petState.x=Math.min(136,Math.max(24,petState.x+dx));
        petState.y=Math.min(105,Math.max(59,petState.y+dy));
      }
      function spawnDrop(x,y,direction=1) {
        const heart=petState.nextHeart;
        petState.nextHeart=!heart;
        petState.drops.push({x,y,direction,heart,phase:Math.random()*Math.PI*2});
      }
      function updateGame(dt) {
        if(!petState.game)return;
        const speed=14+(petState.level-1)*4;
        petState.spawnIn-=dt;
        if(petState.spawnIn<=0){
          const direction=Math.random()<.64?-1:1;
          spawnDrop(direction<0?166:-7,57+Math.random()*50,direction);
          petState.spawnIn=1.05-(petState.level-1)*.065;
        }
        for(let i=petState.drops.length-1;i>=0;i--){
          const d=petState.drops[i];
          d.phase+=dt*3;d.x+=d.direction*speed*dt;
          if(d.x < -13 || d.x > 173){petState.drops.splice(i,1);continue}
          if(Math.abs(d.x-petState.x)<15&&Math.abs(d.y+Math.sin(d.phase)*3-(petState.y-5))<15){
            petState.drops.splice(i,1);
            petState.score+=d.heart?2:1;
            petState.heartPulse=1;
            petState.sparks.push({x:d.x,y:d.y,time:.45});
            canvasEl.dataset.lastPickup=d.heart?'heart':'coin';
            if(d.heart)playRetroTone(1046.5,.10,'triangle',.04);
            else {
              playRetroTone(1174.66,.075,'square',.029);
              playRetroTone(1567.98,.11,'triangle',.045,.055);
            }
          }
        }
        for(const spark of petState.sparks)spark.time-=dt;
        petState.sparks=petState.sparks.filter(s=>s.time>0);
      }
      function drawCollectibles(){
        for(const d of petState.drops){
          const x=Math.round(d.x),y=Math.round(d.y+Math.sin(d.phase)*3);
          if(d.heart){drawPixelHeart(x-3,y-4,true);continue}
          // Stepped, gold pixel coin with a pale rim and vertical glint.
          const sprite=['..ooo..','.olllo.','olyyylo','olypylo','olyyylo','.ohhho.','..ooo..'];
          const ink={o:'#d3943c',l:'#fff0a3',y:'#ffd168',p:'#fff9d1',h:'#f2ad47'};
          sprite.forEach((row,dy)=>[...row].forEach((bit,dx)=>{
            if(bit!=='.')pxDot(x+dx-3,y+dy-3,ink[bit]);
          }));
        }
        for(const d of petState.sparks){
          const r=Math.round(9-d.time*15);
          for(const [dx,dy] of [[r,0],[-r,0],[0,r],[0,-r]])pxDot(d.x+dx,d.y+dy,'#fff2ad');
        }
      }
      function triggerButtonAction(btnName,repeat=false){
        if (!btnName || !(btnName in pressStates)) return;
        if(repeat&&!['A','B','UP','DOWN'].includes(btnName))return;
        pressStates[btnName]=1;
        signalInput();
        if(!repeat&&sfxEnabled)ensureAudioContext();
        canvasEl.dataset.lastButton=btnName;
        if(!repeat)charmVelocity+=(Math.random()>.5?1:-1)*.045;
        switch(btnName){
          case 'A': movePet(7,0);if(!repeat)playCuteArpeggio();break;
          case 'B': movePet(-7,0);if(!repeat)playRetroTone(523.25);break;
          case 'UP': movePet(0,-6);if(!repeat)playRetroTone(659.25,.08,'square',.035);break;
          case 'DOWN': movePet(0,6);if(!repeat)playRetroTone(440,.08,'square',.035);break;
          case 'LEFT':petState.moodShift=(petState.moodShift+2)%3;playRetroTone(587.33);break;
          case 'RIGHT':petState.moodShift=(petState.moodShift+1)%3;playRetroTone(698.46);break;
          case 'START':
            petState.game=!petState.game;
            petState.drops=[];petState.sparks=[];
            if(petState.game){
              delete canvasEl.dataset.lastPickup;petState.score=0;petState.spawnIn=.48;petState.nextHeart=false;
              spawnDrop(37,59,1);spawnDrop(127,102,-1);
              playCuteArpeggio();
            }else playRetroTone(392,.12);
            break;
          case 'SELECT':
            petState.level=petState.level%9+1;playRetroTone(783.99);
            break;
        }
      }

      function updatePointerCoords(clientX, clientY) {
        const rect = canvasEl.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      }

      function checkRaycastHit(clientX, clientY) {
        updatePointerCoords(clientX, clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const hitBtn = hits[0].object.userData.buttonName;
          triggerButtonAction(hitBtn);
          return true;
        }
        return false;
      }

      // Pointer parallax & hover cursor feedback
      window.addEventListener('pointermove', (e) => {
        updatePointerCoords(e.clientX, e.clientY);
        // Subtle 3D tilt following cursor
        targetRotY = pointer.x * 0.14;
        targetRotX = -pointer.y * 0.11;

        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        canvasEl.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      });

      window.addEventListener('pointerleave', () => {
        targetRotX = 0;
        targetRotY = 0;
      });

      canvasEl.addEventListener('pointerdown', (e) => {
        const hit = checkRaycastHit(e.clientX, e.clientY);
        if (!hit) {
          // Clicking anywhere on the screen also gives the pet a cute hop
          updatePointerCoords(e.clientX, e.clientY);
          raycaster.setFromCamera(pointer, camera);
          if (raycaster.intersectObject(screenMesh).length > 0) {
            triggerButtonAction('A');
          }
        }
      });

      // Keyboard controls (Arrows / WASD / Z / X / Enter / Shift)
      window.addEventListener('keydown', (e) => {
        if(e.ctrlKey||e.metaKey||e.altKey)return;
        const key=e.key.toLowerCase();
        if(e.target===soundBtn&&(key==='enter'||key===' '))return;
        if(['arrowup','arrowdown','arrowleft','arrowright',' ','enter'].includes(key))e.preventDefault();
        if (key === 'arrowup' || key === 'w') triggerButtonAction('UP',e.repeat);
        else if (key === 'arrowdown' || key === 's') triggerButtonAction('DOWN',e.repeat);
        else if (key === 'arrowleft' || key === 'a') triggerButtonAction('LEFT',e.repeat);
        else if (key === 'arrowright' || key === 'd') triggerButtonAction('RIGHT',e.repeat);
        else if (key === 'z' || key === ' ') triggerButtonAction('A',e.repeat);
        else if (key === 'x' || key === 'escape') triggerButtonAction('B',e.repeat);
        else if (key === 'enter') triggerButtonAction('START',e.repeat);
        else if (key === 'shift') triggerButtonAction('SELECT',e.repeat);
      });

      // =========================================================================
      // 5. RESPONSIVE CAMERA FRAMING & ANIMATION LOOP
      // =========================================================================
      function handleResize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;

        // Auto-fit camera Z distance so the handheld widget fills ~82% height cleanly
        const targetHeight = 5.35;
        const vFovRad = (camera.fov * Math.PI) / 180;
        let dist = targetHeight / (2 * Math.tan(vFovRad / 2));
        if (camera.aspect < 0.85) {
          dist = dist / (camera.aspect * 1.12);
        }
        camera.position.z = dist;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }

      window.addEventListener('resize', handleResize);
      handleResize();

      let lastTime = performance.now();
      let timeBucket = -1;
      const clockFormat = new Intl.DateTimeFormat('en-US', {hour:'numeric', minute:'2-digit', hour12:true});
      function updateClock(){
        const bucket=Math.floor(Date.now()/60000);
        if(bucket!==timeBucket){timeBucket=bucket;petState.timeText=clockFormat.format(new Date()).replace(/\s/g,' ');}
      }

      function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        const timeSec = now / 1000;

        // 1. Update Bunny Hop & Blink Physics
        if (petState.bunnyHop > 0 || petState.bunnyHopVel !== 0) {
          petState.bunnyHop += petState.bunnyHopVel * dt * 12;
          petState.bunnyHopVel -= 9.5 * dt;
          if (petState.bunnyHop <= 0) {
            petState.bunnyHop = 0;
            petState.bunnyHopVel = 0;
          }
        }

        if (petState.heartPulse > 0) {
          petState.heartPulse = Math.max(0, petState.heartPulse - dt * 2.5);
        }

        petState.blinkTimer -= dt;
        if (petState.blinkTimer <= 0) {
          if (petState.isBlinking) {
            petState.isBlinking = false;
            petState.blinkTimer = 2.6 + Math.random() * 2.4;
          } else {
            petState.isBlinking = true;
            petState.blinkTimer = 0.14;
          }
        }

        updateGame(dt);
        const meta={playing:String(petState.game),level:petState.level,bunnyX:petState.x,bunnyY:petState.y,sky:petState.moodShift,collectibles:petState.drops.length,score:petState.score,clock:petState.timeText,speed:14+(petState.level-1)*4};
        for(const [key,value] of Object.entries(meta))if(canvasEl.dataset[key]!==String(value))canvasEl.dataset[key]=value;

        // 2. Render Pixel Art LCD & Flag Texture Update
        updateClock();
        renderPixelScreen(timeSec);
        screenTexture.needsUpdate = true;

        // 3. Smooth Console Parallax Tilt + Gentle Idle Float
        currentRotX += (targetRotX - currentRotX) * 0.12;
        currentRotY += (targetRotY - currentRotY) * 0.12;
        consoleGroup.rotation.x = currentRotX + Math.sin(timeSec * 1.4) * 0.012;
        consoleGroup.rotation.y = currentRotY + Math.cos(timeSec * 1.1) * 0.015;
        consoleGroup.position.y = Math.sin(timeSec * 1.8) * 0.025;

        // 4. Button Press Depress & Tilt Animations
        Object.keys(pressStates).forEach((k) => {
          pressStates[k] = Math.max(0, pressStates[k] - dt * 6.5);
        });

        const pUp = pressStates.UP;
        const pDown = pressStates.DOWN;
        const pLeft = pressStates.LEFT;
        const pRight = pressStates.RIGHT;
        dpadCapGroup.rotation.x = (pDown - pUp) * 0.18;
        dpadCapGroup.rotation.y = (pRight - pLeft) * 0.18;
        dpadCapGroup.position.z = 0.045 - Math.max(pUp, pDown, pLeft, pRight) * 0.022;

        roundButtons.A.position.z = 0.032 - pressStates.A * 0.025;
        roundButtons.B.position.z = 0.032 - pressStates.B * 0.025;
        pillButtons.START.position.z = 0.035 - pressStates.START * 0.022;
        pillButtons.SELECT.position.z = 0.035 - pressStates.SELECT * 0.022;

        // 5. Gentle Pendulum Sway on Beaded Butterfly Charm
        const ambientSway = Math.sin(timeSec * 2.1) * 0.035;
        charmVelocity += (-charmAngle * 14.0 - charmVelocity * 3.2) * dt;
        charmAngle += charmVelocity * dt;
        charmPivot.rotation.z = ambientSway + charmAngle - currentRotY * 0.35;
        butterflyPendant.rotation.y = 0.18 + Math.sin(timeSec * 2.7) * 0.12;

        // The two lights share a single input response, independent of sound.
        const remaining=Math.max(0,indicatorsUntil-now);
        const lit=remaining>0;
        const ledMaterial=lit?indicatorMaterial:indicatorRestMaterial;
        if(leftLed.material!==ledMaterial)leftLed.material=rightLed.material=ledMaterial;
        if(lit)indicatorMaterial.emissiveIntensity=.55+.6*Math.min(1,remaining/150);
        if(canvasEl.dataset.indicators!==(lit?'lit':'dim'))canvasEl.dataset.indicators=lit?'lit':'dim';

        inspectSound();
        renderer.render(scene, camera);
      }

      // Initialize immediately so preview renders right away
      updateClock();
      renderPixelScreen(0);
      screenTexture.needsUpdate = true;
      requestAnimationFrame(animate);
    })();
