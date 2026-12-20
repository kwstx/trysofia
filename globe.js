/**
 * zerohash — Interactive 3D ASCII / Matrix Globe (`#`, `0`, `.`)
 * High-DPI Canvas 2D renderer with pre-rendered glyph sprite atlas,
 * real Earth continent map, spring-physics cursor repulsion, digital
 * glyph shimmer, click shockwaves, and drag-to-spin inertia.
 */

(() => {
  'use strict';

  /* ========================================================================
     1. Equirectangular World Landmass Map (120 cols x 60 rows)
        Lon: -180°..+180° (left to right), Lat: +90°..-90° (top to bottom)
        '#' = solid land, '+' = coastal/island, '.' = ocean
     ======================================================================== */
  const WORLD_MAP = [
    '........................................................................................................................',
    '........................................................................................................................',
    '............................................######......................................................................',
    '.........................................############...................................................................',
    '........................................##############..................................................................',
    '.......................#####...........################......................#######....................................',
    '..................##############.......################.................##################....########..................',
    '.............#######################....##############.............#########################################............',
    '..........###########################....############...........#################################################.......',
    '........##############################....##########...........#####################################################....',
    '.......################################....########..........########################################################...',
    '.......#################################....######.........##########################################################...',
    '........################################.....####.........###########################################################...',
    '..........##############################.................###########################################################....',
    '............############################.................##########################################################.....',
    '..............##########################.................#########################################################......',
    '...............#########################................####.####################################################.......',
    '................########################................##...###################################################........',
    '.................######################.................#..####################################################.........',
    '..................####################....................####################################################..........',
    '...................###################...................####################################################...........',
    '...................##################...................####################################################............',
    '....................################....................###################################################.............',
    '.....................##############.....................##################################################..............',
    '......................############.......................################################################...............',
    '.......................#########.........................########...####################################................',
    '.........................######..........................#############.################################.................',
    '..........................####...........................############################################...................',
    '...........................###...........................###########################################....................',
    '............................###..........................#########################################......................',
    '.............................###.........................########################################.......................',
    '..............................####.......................###################..#################.........................',
    '...............................######....................##################....###############..........................',
    '...............................########..................#################......#############...........................',
    '................................##########...............################........###########............................',
    '................................############.............###############..........#########.............................',
    '................................#############............##############............#######..............................',
    '................................##############...........#############..............#####...............................',
    '.................................#############...........############................###................................',
    '.................................############............###########..................###...............................',
    '..................................###########............##########....................###....##........................',
    '..................................##########..............########.......................#####.###......................',
    '...................................########...............#######..........................#########....................',
    '...................................#######................######............................##########..................',
    '...................................######..................#####.............................###########................',
    '...................................#####...................####...............................###########...............',
    '...................................####.....................##.................................##########...............',
    '...................................###..........................................................########................',
    '...................................##............................................................######.................',
    '...................................##.............................................................####..................',
    '........................................................................................................................',
    '........................................................................................................................',
    '........................................................................................................................',
    '........................................................................................................................',
    '........................................................................................................................',
    '........................................................................................................................',
    '........................................................................................................................',
    '........................................................................................................................',
    '........................................................................................................................',
    '........................................................................................................................',
  ];

  // Refine map with crisp regional detail (Americas, Europe, Africa, Asia, Australia)
  const MAP_W = WORLD_MAP[0].length;
  const MAP_H = WORLD_MAP.length;

  /**
   * Sample smooth land density [0..1] for (latRad, lonRad) using bilinear filtering
   * plus a tiny deterministic coastal noise for organic pixel-matrix edges.
   */
  function sampleLand(latRad, lonRad) {
    // Normalize lon [-PI, PI] -> [0, 1], lat [PI/2, -PI/2] -> [0, 1]
    let u = (lonRad + Math.PI) / (Math.PI * 2);
    u = ((u % 1) + 1) % 1;
    const v = Math.max(0, Math.min(0.9999, (Math.PI * 0.5 - latRad) / Math.PI));

    const fx = u * MAP_W - 0.5;
    const fy = v * MAP_H - 0.5;

    const x0 = ((Math.floor(fx) % MAP_W) + MAP_W) % MAP_W;
    const x1 = (x0 + 1) % MAP_W;
    const y0 = Math.max(0, Math.min(MAP_H - 1, Math.floor(fy)));
    const y1 = Math.max(0, Math.min(MAP_H - 1, y0 + 1));

    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);

    const val = (x, y) => (WORLD_MAP[y][x] === '#' ? 1 : 0);

    const top = val(x0, y0) * (1 - tx) + val(x1, y0) * tx;
    const bot = val(x0, y1) * (1 - tx) + val(x1, y1) * tx;
    return top * (1 - ty) + bot * ty;
  }

  /* ========================================================================
     2. Pre-rendered Crisp Glyph Sprite Atlas
        Renders `#`, `0`, `1`, `+`, `.` in multiple forest/emerald tones
        at high resolution for blazing 60fps Canvas drawing.
     ======================================================================== */
  const GLYPHS = ['#', '0', '.', '1', '+'];
  const PALETTES = [
    { color: '#6ba87e', weight: 500 }, // 0: ocean sage dot
    { color: '#3b8254', weight: 600 }, // 1: coastal emerald
    { color: '#216339', weight: 700 }, // 2: mid-land forest green
    { color: '#144928', weight: 700 }, // 3: deep-land rich forest green
    { color: '#0d7a3a', weight: 700 }, // 4: active hover bright emerald
    { color: '#083a1c', weight: 700 }, // 5: active hover peak contrast
  ];

  const CELL_SIZE = 44;
  let atlasCanvas = null;

  function buildGlyphAtlas() {
    const c = document.createElement('canvas');
    c.width = GLYPHS.length * CELL_SIZE;
    c.height = PALETTES.length * CELL_SIZE;
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    for (let p = 0; p < PALETTES.length; p++) {
      const pal = PALETTES[p];
      g.fillStyle = pal.color;

      for (let i = 0; i < GLYPHS.length; i++) {
        const ch = GLYPHS[i];
        const cx = i * CELL_SIZE + CELL_SIZE * 0.5;
        const cy = p * CELL_SIZE + CELL_SIZE * 0.5;

        if (ch === '.') {
          // Crisp small circular dot for oceans
          g.beginPath();
          g.arc(cx, cy, 5.4, 0, Math.PI * 2);
          g.fill();
        } else {
          const fontSize = ch === '#' ? 33 : 31;
          g.font = `${pal.weight} ${fontSize}px "JetBrains Mono", ui-monospace, Consolas, monospace`;
          g.fillText(ch, cx, cy + 1);
        }
      }
    }
    atlasCanvas = c;
  }

  /* ========================================================================
     3. Build Spherical Latitude-Longitude Point Lattice
     ======================================================================== */
  const points = [];

  function buildSpherePoints() {
    points.length = 0;

    const LAT_ROWS = 96;
    const BASE_LON_COLS = 186;

    for (let r = 1; r < LAT_ROWS; r++) {
      // Latitude from +84° to -84°
      const lat = ((r / LAT_ROWS) - 0.5) * Math.PI * 0.94;
      const cosLat = Math.cos(lat);
      const sinLat = Math.sin(lat);

      // Keep crisp vertical meridian columns across mid-latitudes,
      // gently thinning only near the extreme poles
      let cols = BASE_LON_COLS;
      if (cosLat < 0.42) {
        cols = Math.max(24, Math.round(BASE_LON_COLS * (cosLat / 0.42)));
      }

      for (let c = 0; c < cols; c++) {
        const lon = (c / cols) * Math.PI * 2 - Math.PI;
        const cosLon = Math.cos(lon);
        const sinLon = Math.sin(lon);

        // Unit sphere coordinates
        const x = cosLat * sinLon;
        const y = sinLat;
        const z = cosLat * cosLon;

        const land = sampleLand(lat, lon);
        // Deterministic hash per grid point for natural '#' / '0' mix
        const seed = Math.abs(Math.sin(r * 127.1 + c * 311.7) * 43758.5453) % 1;

        let glyphIdx = 2; // '.' ocean
        let paletteIdx = 0;
        let baseScale = 0.68;

        if (land > 0.54) {
          // Deep continent: predominantly '#' with occasional '0'
          glyphIdx = seed < 0.78 ? 0 : 1;
          paletteIdx = land > 0.78 ? 3 : 2;
          baseScale = 1.02 + seed * 0.12;
        } else if (land > 0.22) {
          // Coastline & shelf: crisp '0' columns and lighter '#'
          glyphIdx = seed < 0.72 ? 1 : 0;
          paletteIdx = 1;
          baseScale = 0.92 + seed * 0.1;
        } else {
          // Ocean: delicate dot matrix with very rare subtle '0'
          glyphIdx = seed > 0.965 ? 1 : 2;
          paletteIdx = 0;
          baseScale = glyphIdx === 1 ? 0.74 : 0.64;
        }

        points.push({
          x,
          y,
          z,
          land,
          seed,
          glyphIdx,
          paletteIdx,
          baseScale,
          // Spring-physics interactive state
          dx: 0,
          dy: 0,
          vx: 0,
          vy: 0,
          energy: 0,
          shimmerTimer: 0,
          shimmerGlyph: glyphIdx,
        });
      }
    }
  }

  /* ========================================================================
     4. Canvas Setup, Layout Math & Interactive State
     ======================================================================== */
  const stage = document.getElementById('globeStage');
  const canvas = document.getElementById('globeCanvas');
  const ctx = canvas.getContext('2d');

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Globe projection parameters computed dynamically on resize
  let globeRadius = 700;
  let globeCenterX = 0;
  let globeCenterY = 0;
  let globeTopY = 0;

  function resize() {
    width = stage.clientWidth || window.innerWidth;

    // Size the full 3D sphere so its upper dome matches the hero screenshot
    // above the fold, while the full globe continues seamlessly underneath on scroll.
    globeRadius = Math.max(220, Math.min(width * 0.455, 650));
    globeTopY = 22;

    const fullStageHeight = Math.round(globeTopY + globeRadius * 2 + 96);
    stage.style.height = `${fullStageHeight}px`;
    height = fullStageHeight;

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    globeCenterX = width * 0.5;
    globeCenterY = globeTopY + globeRadius;
  }

  // Rotation & interaction state
  let rotY = 0.52; // Frames Americas + Atlantic + Europe/Africa across the dome
  let rotX = 0.24; // Keeps pole behind horizon so meridians curve smoothly without a top fan
  let velY = 0.0012;
  let velX = 0;

  const AUTO_SPEED_Y = 0.0012;
  const BASE_TILT_X = 0.24;

  const pointer = {
    x: -9999,
    y: -9999,
    targetX: -9999,
    targetY: -9999,
    active: false,
    dragging: false,
    lastDragX: 0,
    lastDragY: 0,
    speed: 0,
  };

  // Expanding click/tap shockwave ripples
  const ripples = [];

  function spawnRipple(x, y) {
    ripples.push({
      x,
      y,
      radius: 10,
      maxRadius: Math.min(width, 460) * 0.65,
      strength: 1.0,
    });
  }

  /* ========================================================================
     5. Pointer & Touch Event Handlers
     ======================================================================== */
  function updatePointerCoords(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const nx = clientX - rect.left;
    const ny = clientY - rect.top;
    const dx = nx - pointer.targetX;
    const dy = ny - pointer.targetY;
    if (pointer.active) {
      pointer.speed = Math.min(40, Math.hypot(dx, dy));
    }
    pointer.targetX = nx;
    pointer.targetY = ny;
    pointer.active = true;
  }

  stage.addEventListener('pointermove', (e) => {
    updatePointerCoords(e.clientX, e.clientY);

    if (pointer.dragging) {
      const dx = e.clientX - pointer.lastDragX;
      const dy = e.clientY - pointer.lastDragY;
      pointer.lastDragX = e.clientX;
      pointer.lastDragY = e.clientY;

      rotY += dx * 0.0042;
      rotX = Math.max(-0.95, Math.min(0.45, rotX + dy * 0.0032));
      velY = dx * 0.0042;
      velX = dy * 0.0032;
    }
  });

  stage.addEventListener('pointerdown', (e) => {
    updatePointerCoords(e.clientX, e.clientY);
    pointer.dragging = true;
    pointer.lastDragX = e.clientX;
    pointer.lastDragY = e.clientY;
    stage.classList.add('dragging');
    stage.setPointerCapture(e.pointerId);

    spawnRipple(pointer.targetX, pointer.targetY);
  });

  function endDrag(e) {
    if (!pointer.dragging) return;
    pointer.dragging = false;
    stage.classList.remove('dragging');
    if (e && e.pointerId !== undefined && stage.hasPointerCapture(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }
  }

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  stage.addEventListener('pointerleave', () => {
    if (!pointer.dragging) {
      pointer.active = false;
    }
  });

  /* ========================================================================
     6. Main Animation Loop
     ======================================================================== */
  let frameCount = 0;

  function render() {
    frameCount++;
    ctx.clearRect(0, 0, width, height);

    // Smooth pointer tracking
    if (pointer.active) {
      if (pointer.x < -5000) {
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
      } else {
        pointer.x += (pointer.targetX - pointer.x) * 0.28;
        pointer.y += (pointer.targetY - pointer.y) * 0.28;
      }
    }
    pointer.speed *= 0.86;

    // Update rotation with smooth inertia & subtle cursor-guided drift
    if (!pointer.dragging) {
      const hoverBoost = pointer.active
        ? ((pointer.x - width * 0.5) / Math.max(1, width)) * 0.0016
        : 0;
      velY += (AUTO_SPEED_Y + hoverBoost - velY) * 0.035;
      rotY += velY;

      velX *= 0.92;
      rotX += velX;
      rotX += (BASE_TILT_X - rotX) * 0.015;
    }

    // Update shockwave ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.radius += 7.5;
      rp.strength *= 0.945;
      if (rp.radius > rp.maxRadius || rp.strength < 0.02) {
        ripples.splice(i, 1);
      }
    }

    // Subtle luminous mint-white glow behind the full globe
    const glowGrad = ctx.createRadialGradient(
      globeCenterX,
      globeCenterY,
      globeRadius * 0.08,
      globeCenterX,
      globeCenterY,
      globeRadius * 1.06
    );
    glowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
    glowGrad.addColorStop(0.65, 'rgba(232, 248, 232, 0.18)');
    glowGrad.addColorStop(1, 'rgba(232, 248, 232, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(globeCenterX, globeCenterY, globeRadius * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cursor glow on the globe surface when hovered
    if (pointer.active) {
      const distFromCenter = Math.hypot(pointer.x - globeCenterX, pointer.y - globeCenterY);
      if (distFromCenter < globeRadius * 1.08) {
        const cursorGlow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          4,
          pointer.x,
          pointer.y,
          135
        );
        cursorGlow.addColorStop(0, 'rgba(34, 160, 82, 0.11)');
        cursorGlow.addColorStop(0.55, 'rgba(34, 160, 82, 0.04)');
        cursorGlow.addColorStop(1, 'rgba(34, 160, 82, 0)');
        ctx.fillStyle = cursorGlow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 135, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const focal = globeRadius * 2.8;
    const interactRadius = Math.min(155, Math.max(110, width * 0.115));
    const interactRadiusSq = interactRadius * interactRadius;
    const baseGlyphSize = Math.max(11.5, Math.min(17.5, globeRadius * 0.0215));

    // Visible viewport slice inside the canvas for fast scroll culling
    const stageTop = stage.getBoundingClientRect().top;
    const visMinY = -stageTop - 40;
    const visMaxY = window.innerHeight - stageTop + 40;

    // Render every visible front-hemisphere glyph
    for (let i = 0; i < points.length; i++) {
      const p = points[i];

      // Rotate around Y (longitude spin)
      const x1 = p.x * cosY + p.z * sinY;
      const z1 = -p.x * sinY + p.z * cosY;

      // Rotate around X (tilt)
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      // Cull back hemisphere
      if (z2 < 0.04) {
        // Gently relax spring offsets when rotated out of view
        p.dx *= 0.85;
        p.dy *= 0.85;
        p.energy *= 0.85;
        continue;
      }

      // Perspective projection
      const perspective = focal / (focal - z2 * globeRadius * 0.38);
      const sx = globeCenterX + x1 * globeRadius * perspective;
      const sy = globeCenterY - y2 * globeRadius * perspective;

      // Fast viewport bounds culling (only draws glyphs currently visible on screen)
      if (sx < -24 || sx > width + 24 || sy < visMinY || sy > visMaxY) {
        p.dx *= 0.85;
        p.dy *= 0.85;
        p.energy *= 0.85;
        continue;
      }

      // Cursor interaction: magnetic 3D push + elevation + glyph shimmer
      let targetEnergy = 0;

      if (pointer.active) {
        const mx = sx - pointer.x;
        const my = sy - pointer.y;
        const distSq = mx * mx + my * my;

        if (distSq < interactRadiusSq && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / interactRadius;
          const smooth = falloff * falloff * (3 - 2 * falloff);

          const pushForce = smooth * (2.6 + pointer.speed * 0.08);
          p.vx += (mx / dist) * pushForce;
          p.vy += (my / dist) * pushForce;

          targetEnergy = Math.max(targetEnergy, smooth);

          // Trigger digital character shimmer when cursor sweeps over
          if (smooth > 0.32 && p.shimmerTimer <= 0 && Math.random() < 0.24) {
            p.shimmerTimer = 14 + Math.floor(Math.random() * 18);
            const pool = p.land > 0.25 ? [0, 1, 3, 4] : [1, 3, 4];
            p.shimmerGlyph = pool[Math.floor(Math.random() * pool.length)];
          }
        }
      }

      // Shockwave ripples on click/tap
      for (let r = 0; r < ripples.length; r++) {
        const rp = ripples[r];
        const rx = sx - rp.x;
        const ry = sy - rp.y;
        const d = Math.hypot(rx, ry);
        const band = Math.abs(d - rp.radius);
        if (band < 36 && d > 0.1) {
          const wave = (1 - band / 36) * rp.strength;
          p.vx += (rx / d) * wave * 3.8;
          p.vy += (ry / d) * wave * 3.8;
          targetEnergy = Math.max(targetEnergy, wave * 0.95);
          if (wave > 0.35 && p.shimmerTimer <= 0) {
            p.shimmerTimer = 16;
            p.shimmerGlyph = p.seed > 0.5 ? 0 : 1;
          }
        }
      }

      // Spring-damper physics returning each glyph smoothly to its spherical lattice slot
      p.vx = (p.vx - p.dx * 0.14) * 0.78;
      p.vy = (p.vy - p.dy * 0.14) * 0.78;
      p.dx += p.vx;
      p.dy += p.vy;

      // Energy decay
      if (targetEnergy > p.energy) {
        p.energy += (targetEnergy - p.energy) * 0.35;
      } else {
        p.energy *= 0.91;
      }

      if (p.shimmerTimer > 0) {
        p.shimmerTimer--;
      }

      // Atmospheric spherical limb fade around the entire globe circumference
      const limbFade = Math.pow(Math.max(0, (z2 - 0.04) / 0.96), 1.05);

      // Subtle atmospheric softening only near the very top cap (preserves hero mist)
      const topDist = Math.max(0, Math.min(1, (sy - globeTopY) / (globeRadius * 0.38)));
      const horizonFade = 0.45 + 0.55 * Math.pow(topDist, 0.45);

      let alpha = limbFade * horizonFade;
      if (p.land <= 0.22) {
        alpha *= 0.64; // Ocean dots remain airy & clearly readable
      } else if (p.land <= 0.54) {
        alpha *= 0.88;
      } else {
        alpha *= 1.0;
      }

      // Boost visibility & contrast when touched by cursor
      alpha = Math.min(1, alpha + p.energy * 0.55);
      if (alpha < 0.03) continue;

      // Pick glyph & color palette
      const drawGlyph = p.shimmerTimer > 0 ? p.shimmerGlyph : p.glyphIdx;
      let drawPal = p.paletteIdx;

      if (p.energy > 0.55) {
        drawPal = p.land > 0.35 ? 5 : 4;
      } else if (p.energy > 0.2) {
        drawPal = 4;
      }

      // Perspective size + interactive magnification
      const size =
        baseGlyphSize *
        p.baseScale *
        (0.76 + 0.34 * z2) *
        (1 + p.energy * 0.38);

      const finalX = sx + p.dx - size * 0.5;
      const finalY = sy + p.dy - size * 0.5;

      ctx.globalAlpha = alpha;
      ctx.drawImage(
        atlasCanvas,
        drawGlyph * CELL_SIZE,
        drawPal * CELL_SIZE,
        CELL_SIZE,
        CELL_SIZE,
        finalX,
        finalY,
        size,
        size
      );
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(render);
  }

  /* ========================================================================
     7. UI Wiring (Dropdowns & Demo Modal)
     ======================================================================== */
  function initUI() {
    const modal = document.getElementById('demoModal');
    const openBtn = document.getElementById('getDemoBtn');
    const closeBtn = document.getElementById('closeModalBtn');
    const form = document.getElementById('demoForm');
    const successMsg = document.getElementById('demoSuccess');

    function openModal(e) {
      if (e) e.preventDefault();
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }

    function closeModal() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }

    if (openBtn) openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
      }
    });

    // Wire nav action links and dropdown links to modal cleanly
    document.querySelectorAll('.nav-contact-group, .announcement-pill, .dropdown-menu a').forEach((el) => {
      el.addEventListener('click', openModal);
    });

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        form.hidden = true;
        successMsg.hidden = false;
        setTimeout(() => {
          closeModal();
          setTimeout(() => {
            form.reset();
            form.hidden = false;
            successMsg.hidden = true;
          }, 260);
        }, 1600);
      });
    }

    // Keyboard/click toggle for nav dropdowns
    document.querySelectorAll('.nav-trigger').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = btn.closest('.nav-item');
        const wasOpen = item.classList.contains('open');
        document.querySelectorAll('.nav-item.open').forEach((i) => i.classList.remove('open'));
        if (!wasOpen) item.classList.add('open');
      });
    });

    document.addEventListener('click', () => {
      document.querySelectorAll('.nav-item.open').forEach((i) => i.classList.remove('open'));
    });
  }

  /* ========================================================================
     8. Initialize after Fonts Load
     ======================================================================== */
  function start() {
    buildGlyphAtlas();
    buildSpherePoints();
    resize();
    initUI();
    window.addEventListener('resize', resize);
    requestAnimationFrame(render);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start);
  } else {
    window.addEventListener('DOMContentLoaded', start);
  }
})();
