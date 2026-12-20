/**
 * sofia. — Interactive Dot-Matrix Background & Live API Code Playground
 */

(() => {
  'use strict';

  /* ========================================================================
     1. Interactive Dot-Matrix Background Canvas
     ======================================================================== */
  const canvas = document.getElementById('dotMatrixCanvas');
  const ctx = canvas.getContext('2d');
  const frameEl = document.getElementById('pageFrame');
  const suiteSectionEl = document.getElementById('api-reference');
  const cardGlowEl = document.getElementById('cardGlow');

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const SPACING = 28;
  const dots = [];
  const ripples = [];

  const pointer = {
    x: -9999,
    y: -9999,
    targetX: -9999,
    targetY: -9999,
    active: false,
    speed: 0,
  };

  function buildGrid() {
    dots.length = 0;
    const cols = Math.floor((width - 24) / SPACING);
    const rows = Math.floor((height - 24) / SPACING);
    const offsetX = (width - (cols - 1) * SPACING) * 0.5;
    const offsetY = 24;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = offsetX + c * SPACING;
        const by = offsetY + r * SPACING;
        const seed = Math.abs(Math.sin(r * 127.1 + c * 311.7) * 43758.5453) % 1;
        dots.push({
          bx,
          by,
          dx: 0,
          dy: 0,
          vx: 0,
          vy: 0,
          heat: 0,
          ambient: 0,
          ambientDir: 0,
          glyph: seed < 0.5 ? '0' : '#',
          shimmerTimer: 0,
          col: c,
          row: r,
        });
      }
    }
  }

  function resizeCanvas() {
    const rect = frameEl.getBoundingClientRect();
    width = Math.max(320, Math.round(rect.width));
    // Restrict the interactive dot-matrix canvas strictly to the top hero landing section,
    // leaving the second section underneath on a still pure-black background.
    const cutoffY = suiteSectionEl ? suiteSectionEl.offsetTop - 24 : rect.height;
    height = Math.max(600, Math.round(cutoffY));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildGrid();
  }

  function updatePointer(clientX, clientY) {
    const rect = frameEl.getBoundingClientRect();
    const nx = clientX - rect.left;
    const ny = clientY - rect.top;

    if (pointer.active) {
      pointer.speed = Math.min(36, Math.hypot(nx - pointer.targetX, ny - pointer.targetY));
    }
    pointer.targetX = nx;
    pointer.targetY = ny;
    pointer.active = nx >= -80 && nx <= width + 80 && ny >= -80 && ny <= height + 40;

    // Subtle interactive emerald underglow shift on the hero code card only
    if (cardGlowEl) {
      const cardRect = cardGlowEl.parentElement.getBoundingClientRect();
      const relX = ((clientX - cardRect.left) / Math.max(1, cardRect.width)) * 100;
      const relY = ((clientY - cardRect.top) / Math.max(1, cardRect.height)) * 100;
      const clampedX = Math.max(0, Math.min(100, relX));
      const clampedY = Math.max(0, Math.min(100, relY));
      cardGlowEl.style.setProperty('--mx', `${clampedX.toFixed(1)}%`);
      cardGlowEl.style.setProperty('--my', `${clampedY.toFixed(1)}%`);
    }
  }

  window.addEventListener('pointermove', (e) => {
    updatePointer(e.clientX, e.clientY);
  });

  window.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  frameEl.addEventListener('pointerdown', (e) => {
    // Only spawn background ripple in the top hero dot-matrix region
    if (e.target.closest('button, a, pre, code, .api-suite-section')) return;
    const rect = frameEl.getBoundingClientRect();
    const ry = e.clientY - rect.top;
    if (ry > height) return;
    ripples.push({
      x: e.clientX - rect.left,
      y: ry,
      radius: 8,
      maxRadius: 340,
      strength: 1.0,
    });
  });

  let tick = 0;

  function renderDots() {
    tick++;
    ctx.clearRect(0, 0, width, height);

    if (pointer.active) {
      if (pointer.x < -5000) {
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
      } else {
        pointer.x += (pointer.targetX - pointer.x) * 0.28;
        pointer.y += (pointer.targetY - pointer.y) * 0.28;
      }
    }
    pointer.speed *= 0.88;

    // Occasionally trigger a subtle autonomous green ping in the hero grid
    if (tick % 65 === 0 && dots.length > 0) {
      const heroDots = dots.filter((d) => d.by < 560);
      if (heroDots.length > 0) {
        const pick = heroDots[Math.floor(Math.random() * heroDots.length)];
        if (pick.ambient <= 0.05) {
          pick.ambientDir = 1;
        }
      }
    }

    // Update click ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.radius += 7.5;
      rp.strength *= 0.94;
      if (rp.radius > rp.maxRadius || rp.strength < 0.02) {
        ripples.splice(i, 1);
      }
    }

    const frameTop = frameEl.getBoundingClientRect().top;
    const visMinY = -frameTop - 60;
    const visMaxY = window.innerHeight - frameTop + 60;

    // Soft radial cursor spotlight on the dot grid
    if (pointer.active && pointer.y >= visMinY - 120 && pointer.y <= visMaxY + 120) {
      const spot = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        2,
        pointer.x,
        pointer.y,
        175
      );
      spot.addColorStop(0, 'rgba(74, 222, 128, 0.09)');
      spot.addColorStop(0.5, 'rgba(34, 197, 94, 0.03)');
      spot.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 175, 0, Math.PI * 2);
      ctx.fill();
    }

    const interactR = 152;
    const interactRSq = interactR * interactR;
    const hotDots = [];

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];

      // Ambient ping animation
      if (d.ambientDir === 1) {
        d.ambient += 0.03;
        if (d.ambient >= 0.85) d.ambientDir = -1;
      } else if (d.ambientDir === -1) {
        d.ambient -= 0.012;
        if (d.ambient <= 0) {
          d.ambient = 0;
          d.ambientDir = 0;
        }
      }

      if (d.by < visMinY || d.by > visMaxY) {
        d.heat *= 0.9;
        d.dx *= 0.85;
        d.dy *= 0.85;
        continue;
      }

      let targetHeat = 0;

      // Cursor proximity force & emerald heat
      if (pointer.active) {
        const mx = d.bx - pointer.x;
        const my = d.by - pointer.y;
        const distSq = mx * mx + my * my;

        if (distSq < interactRSq && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const norm = 1 - dist / interactR;
          const smooth = norm * norm * (3 - 2 * norm);

          const force = smooth * (1.2 + pointer.speed * 0.045);
          d.vx += (mx / dist) * force;
          d.vy += (my / dist) * force;
          targetHeat = Math.max(targetHeat, smooth);
        }
      }

      // Click shockwave ripples
      for (let r = 0; r < ripples.length; r++) {
        const rp = ripples[r];
        const rx = d.bx - rp.x;
        const ry = d.by - rp.y;
        const dist = Math.hypot(rx, ry);
        const band = Math.abs(dist - rp.radius);
        if (band < 34 && dist > 0.1) {
          const wave = (1 - band / 34) * rp.strength;
          d.vx += (rx / dist) * wave * 2.2;
          d.vy += (ry / dist) * wave * 2.2;
          targetHeat = Math.max(targetHeat, wave);
        }
      }

      // Spring-damper physics
      d.vx = (d.vx - d.dx * 0.15) * 0.76;
      d.vy = (d.vy - d.dy * 0.15) * 0.76;
      d.dx += d.vx;
      d.dy += d.vy;

      // Smooth heat decay (leaves a gentle emerald trail)
      if (targetHeat > d.heat) {
        if (targetHeat > 0.45 && d.shimmerTimer <= 0 && Math.random() < 0.2) {
          d.shimmerTimer = 14;
        }
        d.heat += (targetHeat - d.heat) * 0.36;
      } else {
        d.heat *= 0.935;
      }

      if (d.shimmerTimer > 0) {
        d.shimmerTimer--;
      }

      const energy = Math.max(d.heat, d.ambient);
      const px = d.bx + d.dx;
      const py = d.by + d.dy;

      // Fade the glyph matrix smoothly to pure black before the second section begins
      const verticalFade = d.by < 560 ? 1 : Math.max(0, 1 - (d.by - 560) / Math.max(120, height - 560));
      if (verticalFade <= 0.01 && energy <= 0.04) continue;

      const ch = d.shimmerTimer > 0 ? (d.glyph === '0' ? '#' : '0') : d.glyph;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (energy > 0.04) {
        // Crisp illuminated emerald 0 / # glyph with subtle glow (no round dot disc)
        const fontSize = (10.5 + energy * 3.2).toFixed(1);
        ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, Consolas, monospace`;
        ctx.shadowColor = `rgba(74, 222, 128, ${(energy * 0.75).toFixed(3)})`;
        ctx.shadowBlur = 4 + energy * 10;
        ctx.fillStyle = `rgba(94, 234, 138, ${(0.3 + energy * 0.7).toFixed(3)})`;
        ctx.fillText(ch, px, py);
        ctx.shadowBlur = 0;

        if (d.heat > 0.22) {
          hotDots.push({ x: px, y: py, e: d.heat });
        }
      } else {
        // Subtle resting 0 / # glyph matching the minimalist dark matrix
        ctx.font = '500 10px "JetBrains Mono", ui-monospace, Consolas, monospace';
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.11 * verticalFade).toFixed(3)})`;
        ctx.fillText(ch, px, py);
      }
    }

    // Subtle hairline emerald signal links between neighboring heated dots
    if (hotDots.length > 1) {
      ctx.lineWidth = 0.8;
      for (let i = 0; i < hotDots.length; i++) {
        const a = hotDots[i];
        for (let j = i + 1; j < hotDots.length; j++) {
          const b = hotDots[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < SPACING * 1.55) {
            const alpha = Math.min(a.e, b.e) * (1 - dist / (SPACING * 1.55)) * 0.28;
            ctx.strokeStyle = `rgba(74, 222, 128, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    }

    requestAnimationFrame(renderDots);
  }

  /* ========================================================================
     2. Interactive API Code Playground (SMS / MMS / iMessage x curl / Node.js / Python)
     ======================================================================== */
  const SNIPPETS = {
    sms: {
      endpoint: '/v1/messages',
      node: {
        html: `<span class="tk-kw">const</span> <span class="tk-id">key</span> <span class="tk-op">=</span> <span class="tk-id">crypto.randomUUID</span><span class="tk-op">();</span> <span class="tk-cm">// make it once; reuse it if you retry</span>
<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span><span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">, {</span>
  <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
  <span class="tk-id">headers</span><span class="tk-op">: {</span>
    <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
    <span class="tk-key">"Idempotency-Key"</span><span class="tk-op">:</span> <span class="tk-id">key</span><span class="tk-op">,</span>
    <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
  <span class="tk-op">},</span>
  <span class="tk-id">signal</span><span class="tk-op">:</span> <span class="tk-id">AbortSignal.timeout</span><span class="tk-op">(</span><span class="tk-num">35000</span><span class="tk-op">),</span>
  <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
    <span class="tk-id">to</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan, see you Thursday at 3pm."</span><span class="tk-op">,</span>
    <span class="tk-id">consent_attested</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-op">}),</span>
<span class="tk-op">});</span>
<span class="tk-kw">const</span> <span class="tk-op">{</span> <span class="tk-id">data</span> <span class="tk-op">} =</span> <span class="tk-kw">await</span> <span class="tk-id">res.json</span><span class="tk-op">();</span>`,
        raw: `const key = crypto.randomUUID(); // make it once; reuse it if you retry
const res = await fetch("https://api.trysofia.com/v1/messages", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "Idempotency-Key": key,
    "Content-Type": "application/json",
  },
  signal: AbortSignal.timeout(35000),
  body: JSON.stringify({
    to: "+12125550199",
    body: "Hi Jordan, see you Thursday at 3pm.",
    consent_attested: true,
  }),
});
const { data } = await res.json();`,
      },
      curl: {
        html: `<span class="tk-id">curl</span> <span class="tk-op">-X</span> <span class="tk-str">POST</span> <span class="tk-str">"https://api.trysofia.com/v1/messages"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"X-API-Key: $SOFIA_API_KEY"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Idempotency-Key: $(uuidgen)"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Content-Type: application/json"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-d</span> <span class="tk-op">'{</span>
    <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan, see you Thursday at 3pm."</span><span class="tk-op">,</span>
    <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}'</span>`,
        raw: `curl -X POST "https://api.trysofia.com/v1/messages" \\
  -H "X-API-Key: $SOFIA_API_KEY" \\
  -H "Idempotency-Key: $(uuidgen)" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "+12125550199",
    "body": "Hi Jordan, see you Thursday at 3pm.",
    "consent_attested": true
  }'`,
      },
      python: {
        html: `<span class="tk-kw">import</span> <span class="tk-id">os, uuid, httpx</span>

<span class="tk-id">key</span> <span class="tk-op">=</span> <span class="tk-id">str</span><span class="tk-op">(</span><span class="tk-id">uuid.uuid4</span><span class="tk-op">())</span> <span class="tk-cm"># make it once; reuse it if you retry</span>
<span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-id">httpx.post</span><span class="tk-op">(</span>
    <span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">={</span>
        <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">os.environ</span><span class="tk-op">[</span><span class="tk-str">"SOFIA_API_KEY"</span><span class="tk-op">],</span>
        <span class="tk-key">"Idempotency-Key"</span><span class="tk-op">:</span> <span class="tk-id">key</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">timeout</span><span class="tk-op">=</span><span class="tk-num">35.0</span><span class="tk-op">,</span>
    <span class="tk-id">json</span><span class="tk-op">={</span>
        <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
        <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan, see you Thursday at 3pm."</span><span class="tk-op">,</span>
        <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">True</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
<span class="tk-op">)</span>
<span class="tk-id">data</span> <span class="tk-op">=</span> <span class="tk-id">res.json</span><span class="tk-op">()[</span><span class="tk-str">"data"</span><span class="tk-op">]</span>`,
        raw: `import os, uuid, httpx

key = str(uuid.uuid4()) # make it once; reuse it if you retry
res = httpx.post(
    "https://api.trysofia.com/v1/messages",
    headers={
        "X-API-Key": os.environ["SOFIA_API_KEY"],
        "Idempotency-Key": key,
    },
    timeout=35.0,
    json={
        "to": "+12125550199",
        "body": "Hi Jordan, see you Thursday at 3pm.",
        "consent_attested": True,
    },
)
data = res.json()["data"]`,
      },
      response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475132359"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"queued"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
      webhook: `<span class="tk-op">{</span>
  <span class="tk-key">"event"</span><span class="tk-op">:</span> <span class="tk-str">"message_delivered"</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475132359"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"delivered"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
    },
    mms: {
      endpoint: '/v1/messages',
      node: {
        html: `<span class="tk-kw">const</span> <span class="tk-id">key</span> <span class="tk-op">=</span> <span class="tk-id">crypto.randomUUID</span><span class="tk-op">();</span> <span class="tk-cm">// make it once; reuse it if you retry</span>
<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span><span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">, {</span>
  <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
  <span class="tk-id">headers</span><span class="tk-op">: {</span>
    <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
    <span class="tk-key">"Idempotency-Key"</span><span class="tk-op">:</span> <span class="tk-id">key</span><span class="tk-op">,</span>
    <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
  <span class="tk-op">},</span>
  <span class="tk-id">signal</span><span class="tk-op">:</span> <span class="tk-id">AbortSignal.timeout</span><span class="tk-op">(</span><span class="tk-num">35000</span><span class="tk-op">),</span>
  <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
    <span class="tk-id">to</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-str">"Your receipt for Order #4821 is attached."</span><span class="tk-op">,</span>
    <span class="tk-id">media_urls</span><span class="tk-op">: [</span><span class="tk-str">"https://cdn.example.com/receipt-4821.png"</span><span class="tk-op">],</span>
    <span class="tk-id">consent_attested</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-op">}),</span>
<span class="tk-op">});</span>
<span class="tk-kw">const</span> <span class="tk-op">{</span> <span class="tk-id">data</span> <span class="tk-op">} =</span> <span class="tk-kw">await</span> <span class="tk-id">res.json</span><span class="tk-op">();</span>`,
        raw: `const key = crypto.randomUUID(); // make it once; reuse it if you retry
const res = await fetch("https://api.trysofia.com/v1/messages", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "Idempotency-Key": key,
    "Content-Type": "application/json",
  },
  signal: AbortSignal.timeout(35000),
  body: JSON.stringify({
    to: "+12125550199",
    body: "Your receipt for Order #4821 is attached.",
    media_urls: ["https://cdn.example.com/receipt-4821.png"],
    consent_attested: true,
  }),
});
const { data } = await res.json();`,
      },
      curl: {
        html: `<span class="tk-id">curl</span> <span class="tk-op">-X</span> <span class="tk-str">POST</span> <span class="tk-str">"https://api.trysofia.com/v1/messages"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"X-API-Key: $SOFIA_API_KEY"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Content-Type: application/json"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-d</span> <span class="tk-op">'{</span>
    <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Your receipt for Order #4821 is attached."</span><span class="tk-op">,</span>
    <span class="tk-key">"media_urls"</span><span class="tk-op">: [</span><span class="tk-str">"https://cdn.example.com/receipt-4821.png"</span><span class="tk-op">],</span>
    <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}'</span>`,
        raw: `curl -X POST "https://api.trysofia.com/v1/messages" \\
  -H "X-API-Key: $SOFIA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "+12125550199",
    "body": "Your receipt for Order #4821 is attached.",
    "media_urls": ["https://cdn.example.com/receipt-4821.png"],
    "consent_attested": true
  }'`,
      },
      python: {
        html: `<span class="tk-kw">import</span> <span class="tk-id">os, uuid, httpx</span>

<span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-id">httpx.post</span><span class="tk-op">(</span>
    <span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">={</span><span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">os.environ</span><span class="tk-op">[</span><span class="tk-str">"SOFIA_API_KEY"</span><span class="tk-op">]},</span>
    <span class="tk-id">json</span><span class="tk-op">={</span>
        <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
        <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Your receipt for Order #4821 is attached."</span><span class="tk-op">,</span>
        <span class="tk-key">"media_urls"</span><span class="tk-op">: [</span><span class="tk-str">"https://cdn.example.com/receipt-4821.png"</span><span class="tk-op">],</span>
        <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">True</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
<span class="tk-op">)</span>`,
        raw: `import os, uuid, httpx

res = httpx.post(
    "https://api.trysofia.com/v1/messages",
    headers={"X-API-Key": os.environ["SOFIA_API_KEY"]},
    json={
        "to": "+12125550199",
        "body": "Your receipt for Order #4821 is attached.",
        "media_urls": ["https://cdn.example.com/receipt-4821.png"],
        "consent_attested": True,
    },
)`,
      },
      response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475132904"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"queued"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
      webhook: `<span class="tk-op">{</span>
  <span class="tk-key">"event"</span><span class="tk-op">:</span> <span class="tk-str">"message_delivered"</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475132904"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"delivered"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
    },
    imessage: {
      endpoint: '/v1/messages',
      node: {
        html: `<span class="tk-kw">const</span> <span class="tk-id">key</span> <span class="tk-op">=</span> <span class="tk-id">crypto.randomUUID</span><span class="tk-op">();</span> <span class="tk-cm">// make it once; reuse it if you retry</span>
<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span><span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">, {</span>
  <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
  <span class="tk-id">headers</span><span class="tk-op">: {</span>
    <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
    <span class="tk-key">"Idempotency-Key"</span><span class="tk-op">:</span> <span class="tk-id">key</span><span class="tk-op">,</span>
    <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
  <span class="tk-op">},</span>
  <span class="tk-id">signal</span><span class="tk-op">:</span> <span class="tk-id">AbortSignal.timeout</span><span class="tk-op">(</span><span class="tk-num">35000</span><span class="tk-op">),</span>
  <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
    <span class="tk-id">channel</span><span class="tk-op">:</span> <span class="tk-str">"imessage"</span><span class="tk-op">,</span>
    <span class="tk-id">to</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan — your onboarding call starts in 10m."</span><span class="tk-op">,</span>
    <span class="tk-id">fallback_sms</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-op">}),</span>
<span class="tk-op">});</span>
<span class="tk-kw">const</span> <span class="tk-op">{</span> <span class="tk-id">data</span> <span class="tk-op">} =</span> <span class="tk-kw">await</span> <span class="tk-id">res.json</span><span class="tk-op">();</span>`,
        raw: `const key = crypto.randomUUID(); // make it once; reuse it if you retry
const res = await fetch("https://api.trysofia.com/v1/messages", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "Idempotency-Key": key,
    "Content-Type": "application/json",
  },
  signal: AbortSignal.timeout(35000),
  body: JSON.stringify({
    channel: "imessage",
    to: "+12125550199",
    body: "Hi Jordan — your onboarding call starts in 10m.",
    fallback_sms: true,
  }),
});
const { data } = await res.json();`,
      },
      curl: {
        html: `<span class="tk-id">curl</span> <span class="tk-op">-X</span> <span class="tk-str">POST</span> <span class="tk-str">"https://api.trysofia.com/v1/messages"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"X-API-Key: $SOFIA_API_KEY"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Content-Type: application/json"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-d</span> <span class="tk-op">'{</span>
    <span class="tk-key">"channel"</span><span class="tk-op">:</span> <span class="tk-str">"imessage"</span><span class="tk-op">,</span>
    <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan — your onboarding call starts in 10m."</span><span class="tk-op">,</span>
    <span class="tk-key">"fallback_sms"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}'</span>`,
        raw: `curl -X POST "https://api.trysofia.com/v1/messages" \\
  -H "X-API-Key: $SOFIA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "channel": "imessage",
    "to": "+12125550199",
    "body": "Hi Jordan — your onboarding call starts in 10m.",
    "fallback_sms": true
  }'`,
      },
      python: {
        html: `<span class="tk-kw">import</span> <span class="tk-id">os, httpx</span>

<span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-id">httpx.post</span><span class="tk-op">(</span>
    <span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">={</span><span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">os.environ</span><span class="tk-op">[</span><span class="tk-str">"SOFIA_API_KEY"</span><span class="tk-op">]},</span>
    <span class="tk-id">json</span><span class="tk-op">={</span>
        <span class="tk-key">"channel"</span><span class="tk-op">:</span> <span class="tk-str">"imessage"</span><span class="tk-op">,</span>
        <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
        <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan — your onboarding call starts in 10m."</span><span class="tk-op">,</span>
        <span class="tk-key">"fallback_sms"</span><span class="tk-op">:</span> <span class="tk-bool">True</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
<span class="tk-op">)</span>`,
        raw: `import os, httpx

res = httpx.post(
    "https://api.trysofia.com/v1/messages",
    headers={"X-API-Key": os.environ["SOFIA_API_KEY"]},
    json={
        "channel": "imessage",
        "to": "+12125550199",
        "body": "Hi Jordan — your onboarding call starts in 10m.",
        "fallback_sms": True,
    },
)`,
      },
      response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475133412"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"queued"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
      webhook: `<span class="tk-op">{</span>
  <span class="tk-key">"event"</span><span class="tk-op">:</span> <span class="tk-str">"message_delivered"</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475133412"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"delivered"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
    },
  };

  let activeChannel = 'sms';
  let activeLang = 'node';

  function initPlayground() {
    const reqEl = document.getElementById('requestCode');
    const resEl = document.getElementById('responseCode');
    const whEl = document.getElementById('webhookCode');
    const copyBtn = document.getElementById('copyCodeBtn');

    function syncCode() {
      const ch = SNIPPETS[activeChannel];
      const lang = ch[activeLang];
      reqEl.innerHTML = lang.html;
      resEl.innerHTML = ch.response;
      whEl.innerHTML = ch.webhook;
    }

    document.querySelectorAll('[data-channel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeChannel = btn.dataset.channel;
        document.querySelectorAll('[data-channel]').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        syncCode();
      });
    });

    document.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLang = btn.dataset.lang;
        document.querySelectorAll('[data-lang]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        syncCode();
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const raw = SNIPPETS[activeChannel][activeLang].raw;
        try {
          await navigator.clipboard.writeText(raw);
        } catch (_) {
          // Fallback ignored in restricted contexts
        }
        copyBtn.classList.add('copied');
        setTimeout(() => copyBtn.classList.remove('copied'), 1500);
      });
    }

    syncCode();
  }

  /* ========================================================================
     3. Second Section: Everything you need to text, in one API.
     ======================================================================== */
  const EXPLORER_DATA = {
    messages: {
      tabs: [
        { id: 'sms', label: 'SMS' },
        { id: 'mms', label: 'MMS' },
        { id: 'imessage', label: 'iMessage' },
        { id: 'bulk', label: 'Bulk' },
        { id: 'calls', label: 'Calls' },
        { id: 'replies', label: 'Replies' },
        { id: 'whatsapp', label: 'WhatsApp', soon: true },
        { id: 'tollfree', label: 'Toll-free', soon: true },
        { id: 'shortcode', label: 'Short code', soon: true },
        { id: 'rcs', label: 'RCS', soon: true },
      ],
      endpoints: {
        sms: {
          method: 'POST',
          path: '/v1/messages',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">key</span> <span class="tk-op">=</span> <span class="tk-id">crypto.randomUUID</span><span class="tk-op">();</span> <span class="tk-cm">// make it once; reuse it if you retry</span>
<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"Idempotency-Key"</span><span class="tk-op">:</span> <span class="tk-id">key</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">signal</span><span class="tk-op">:</span> <span class="tk-id">AbortSignal.timeout</span><span class="tk-op">(</span><span class="tk-num">35000</span><span class="tk-op">),</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">to</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
      <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-str">"Your order #1042 has shipped."</span><span class="tk-op">,</span>
      <span class="tk-id">consent_attested</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const key = crypto.randomUUID(); // make it once; reuse it if you retry
const res = await fetch(
  "https://api.trysofia.com/v1/messages",
  {
    method: "POST",
    headers: {
      "X-API-Key": process.env.SOFIA_API_KEY,
      "Idempotency-Key": key,
      "X-Sub-Account-Id": "5120",
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(35000),
    body: JSON.stringify({
      to: "+12125550199",
      body: "Your order #1042 has shipped.",
      consent_attested: true,
    }),
  },
);`,
          },
          curl: {
            html: `<span class="tk-id">curl</span> <span class="tk-op">-X</span> <span class="tk-str">POST</span> <span class="tk-str">"https://api.trysofia.com/v1/messages"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"X-API-Key: $SOFIA_API_KEY"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"X-Sub-Account-Id: 5120"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Content-Type: application/json"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-d</span> <span class="tk-op">'{</span>
    <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Your order #1042 has shipped."</span><span class="tk-op">,</span>
    <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}'</span>`,
            raw: `curl -X POST "https://api.trysofia.com/v1/messages" \\
  -H "X-API-Key: $SOFIA_API_KEY" \\
  -H "X-Sub-Account-Id: 5120" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "+12125550199",
    "body": "Your order #1042 has shipped.",
    "consent_attested": true
  }'`,
          },
          python: {
            html: `<span class="tk-kw">import</span> <span class="tk-id">os, uuid, httpx</span>

<span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-id">httpx.post</span><span class="tk-op">(</span>
    <span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">={</span>
        <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">os.environ</span><span class="tk-op">[</span><span class="tk-str">"SOFIA_API_KEY"</span><span class="tk-op">],</span>
        <span class="tk-key">"Idempotency-Key"</span><span class="tk-op">:</span> <span class="tk-id">str</span><span class="tk-op">(</span><span class="tk-id">uuid.uuid4</span><span class="tk-op">()),</span>
        <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">json</span><span class="tk-op">={</span>
        <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
        <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Your order #1042 has shipped."</span><span class="tk-op">,</span>
        <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">True</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
<span class="tk-op">)</span>`,
            raw: `import os, uuid, httpx

res = httpx.post(
    "https://api.trysofia.com/v1/messages",
    headers={
        "X-API-Key": os.environ["SOFIA_API_KEY"],
        "Idempotency-Key": str(uuid.uuid4()),
        "X-Sub-Account-Id": "5120",
    },
    json={
        "to": "+12125550199",
        "body": "Your order #1042 has shipped.",
        "consent_attested": True,
    },
)`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475132359"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"queued"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        mms: {
          method: 'POST',
          path: '/v1/messages',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">to</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
      <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-str">"Package delivered at your front door."</span><span class="tk-op">,</span>
      <span class="tk-id">media_urls</span><span class="tk-op">: [</span><span class="tk-str">"https://cdn.example.com/proof.jpg"</span><span class="tk-op">],</span>
      <span class="tk-id">consent_attested</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/messages", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    to: "+12125550199",
    body: "Package delivered at your front door.",
    media_urls: ["https://cdn.example.com/proof.jpg"],
    consent_attested: true,
  }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475132811"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"queued"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        imessage: {
          method: 'POST',
          path: '/v1/messages',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/messages"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">channel</span><span class="tk-op">:</span> <span class="tk-str">"imessage"</span><span class="tk-op">,</span>
      <span class="tk-id">to</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
      <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-str">"Welcome aboard! Reply anytime with questions."</span><span class="tk-op">,</span>
      <span class="tk-id">fallback_sms</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/messages", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    channel: "imessage",
    to: "+12125550199",
    body: "Welcome aboard! Reply anytime with questions.",
    fallback_sms: true,
  }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"message_id"</span><span class="tk-op">:</span> <span class="tk-str">"179088672338905475133402"</span><span class="tk-op">,</span>
    <span class="tk-key">"channel"</span><span class="tk-op">:</span> <span class="tk-str">"imessage"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"queued"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        bulk: {
          method: 'POST',
          path: '/v1/messages/bulk',
          status: '202',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/messages/bulk"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">recipients</span><span class="tk-op">: [</span><span class="tk-str">"+12125550199"</span><span class="tk-op">,</span> <span class="tk-str">"+14155550142"</span><span class="tk-op">],</span>
      <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-str">"Reminder: your appointment is tomorrow at 10am."</span><span class="tk-op">,</span>
      <span class="tk-id">consent_attested</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/messages/bulk", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    recipients: ["+12125550199", "+14155550142"],
    body: "Reminder: your appointment is tomorrow at 10am.",
    consent_attested: true,
  }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"batch_id"</span><span class="tk-op">:</span> <span class="tk-str">"batch_9821048291"</span><span class="tk-op">,</span>
    <span class="tk-key">"accepted"</span><span class="tk-op">:</span> <span class="tk-num">2</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        calls: {
          method: 'POST',
          path: '/v1/calls/forward',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/calls/forward"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">number</span><span class="tk-op">:</span> <span class="tk-str">"+12125550100"</span><span class="tk-op">,</span>
      <span class="tk-id">forward_to</span><span class="tk-op">:</span> <span class="tk-str">"+12125550188"</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/calls/forward", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    number: "+12125550100",
    forward_to: "+12125550188",
  }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"number"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550100"</span><span class="tk-op">,</span>
    <span class="tk-key">"forwarding"</span><span class="tk-op">:</span> <span class="tk-str">"active"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        replies: {
          method: 'GET',
          path: '/v1/messages/replies',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/messages/replies?limit=10"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/messages/replies?limit=10", {
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
  },
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: [{</span>
    <span class="tk-key">"from"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Thanks, see you then!"</span>
  <span class="tk-op">}]</span>
<span class="tk-op">}</span>`,
        },
      },
    },
    numbers: {
      tabs: [
        { id: 'search', label: 'Search' },
        { id: 'buy', label: 'Provision' },
        { id: 'list', label: 'List' },
      ],
      endpoints: {
        search: {
          method: 'GET',
          path: '/v1/numbers/available',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/numbers/available?area_code=212"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/numbers/available?area_code=212", {
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
  },
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: [</span>
    <span class="tk-str">"+12125550148"</span><span class="tk-op">,</span>
    <span class="tk-str">"+12125550192"</span>
  <span class="tk-op">]</span>
<span class="tk-op">}</span>`,
        },
        buy: {
          method: 'POST',
          path: '/v1/numbers',
          status: '201',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/numbers"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span> <span class="tk-id">number</span><span class="tk-op">:</span> <span class="tk-str">"+12125550148"</span> <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/numbers", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ number: "+12125550148" }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"number"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550148"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"active"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        list: {
          method: 'GET',
          path: '/v1/numbers',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/numbers"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/numbers", {
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
  },
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: [{</span>
    <span class="tk-key">"number"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550148"</span><span class="tk-op">,</span>
    <span class="tk-key">"capabilities"</span><span class="tk-op">: [</span><span class="tk-str">"sms"</span><span class="tk-op">,</span> <span class="tk-str">"mms"</span><span class="tk-op">]</span>
  <span class="tk-op">}]</span>
<span class="tk-op">}</span>`,
        },
      },
    },
    registration: {
      tabs: [
        { id: 'brand', label: '10DLC Brand' },
        { id: 'campaign', label: 'Campaign' },
      ],
      endpoints: {
        brand: {
          method: 'POST',
          path: '/v1/registrations/brands',
          status: '201',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/registrations/brands"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">legal_name</span><span class="tk-op">:</span> <span class="tk-str">"Acme Dental Group LLC"</span><span class="tk-op">,</span>
      <span class="tk-id">ein</span><span class="tk-op">:</span> <span class="tk-str">"84-1234567"</span><span class="tk-op">,</span>
      <span class="tk-id">website</span><span class="tk-op">:</span> <span class="tk-str">"https://acmedental.example"</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/registrations/brands", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    legal_name: "Acme Dental Group LLC",
    ein: "84-1234567",
    website: "https://acmedental.example",
  }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"brand_id"</span><span class="tk-op">:</span> <span class="tk-str">"br_01J9X4K2M7"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"verified"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        campaign: {
          method: 'POST',
          path: '/v1/registrations/campaigns',
          status: '201',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/registrations/campaigns"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">brand_id</span><span class="tk-op">:</span> <span class="tk-str">"br_01J9X4K2M7"</span><span class="tk-op">,</span>
      <span class="tk-id">use_case</span><span class="tk-op">:</span> <span class="tk-str">"CUSTOMER_CARE"</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/registrations/campaigns", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    brand_id: "br_01J9X4K2M7",
    use_case: "CUSTOMER_CARE",
  }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"campaign_id"</span><span class="tk-op">:</span> <span class="tk-str">"cmp_8921304"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"submitted"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
      },
    },
    compliance: {
      tabs: [
        { id: 'check', label: 'Pre-flight Check' },
        { id: 'optout', label: 'Opt-outs' },
      ],
      endpoints: {
        check: {
          method: 'POST',
          path: '/v1/compliance/check',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/compliance/check"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">to</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
      <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-str">"Your order #1042 has shipped. Reply STOP to opt out."</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/compliance/check", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    to: "+12125550199",
    body: "Your order #1042 has shipped. Reply STOP to opt out.",
  }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"allowed"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
    <span class="tk-key">"quiet_hours"</span><span class="tk-op">:</span> <span class="tk-str">"pass"</span><span class="tk-op">,</span>
    <span class="tk-key">"opt_out_status"</span><span class="tk-op">:</span> <span class="tk-str">"subscribed"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        optout: {
          method: 'GET',
          path: '/v1/compliance/opt-outs',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/compliance/opt-outs"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"X-Sub-Account-Id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/compliance/opt-outs", {
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "X-Sub-Account-Id": "5120",
  },
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"total_suppressed"</span><span class="tk-op">:</span> <span class="tk-num">14</span><span class="tk-op">,</span>
    <span class="tk-key">"auto_enforced"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
      },
    },
    subaccounts: {
      tabs: [
        { id: 'create', label: 'Create' },
        { id: 'billing', label: 'Stripe Billing' },
      ],
      endpoints: {
        create: {
          method: 'POST',
          path: '/v1/sub-accounts',
          status: '201',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/sub-accounts"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
      <span class="tk-key">"Content-Type"</span><span class="tk-op">:</span> <span class="tk-str">"application/json"</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
    <span class="tk-id">body</span><span class="tk-op">:</span> <span class="tk-id">JSON.stringify</span><span class="tk-op">({</span>
      <span class="tk-id">name</span><span class="tk-op">:</span> <span class="tk-str">"Northwind Realty"</span><span class="tk-op">,</span>
      <span class="tk-id">stripe_customer_id</span><span class="tk-op">:</span> <span class="tk-str">"cus_R8k2mN91x"</span><span class="tk-op">,</span>
    <span class="tk-op">}),</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/sub-accounts", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.SOFIA_API_KEY,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    name: "Northwind Realty",
    stripe_customer_id: "cus_R8k2mN91x",
  }),
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"sub_account_id"</span><span class="tk-op">:</span> <span class="tk-str">"5120"</span><span class="tk-op">,</span>
    <span class="tk-key">"status"</span><span class="tk-op">:</span> <span class="tk-str">"active"</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
        billing: {
          method: 'GET',
          path: '/v1/sub-accounts/5120/usage',
          status: '200',
          node: {
            html: `<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span>
  <span class="tk-str">"https://api.trysofia.com/v1/sub-accounts/5120/usage"</span><span class="tk-op">,</span>
  <span class="tk-op">{</span>
    <span class="tk-id">headers</span><span class="tk-op">: {</span>
      <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.SOFIA_API_KEY</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
  <span class="tk-op">},</span>
<span class="tk-op">);</span>`,
            raw: `const res = await fetch("https://api.trysofia.com/v1/sub-accounts/5120/usage", {
  headers: { "X-API-Key": process.env.SOFIA_API_KEY },
});`,
          },
          response: `<span class="tk-op">{</span>
  <span class="tk-key">"success"</span><span class="tk-op">:</span> <span class="tk-bool">true</span><span class="tk-op">,</span>
  <span class="tk-key">"data"</span><span class="tk-op">: {</span>
    <span class="tk-key">"messages_sent"</span><span class="tk-op">:</span> <span class="tk-num">14820</span><span class="tk-op">,</span>
    <span class="tk-key">"stripe_synced"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}</span>
<span class="tk-op">}</span>`,
        },
      },
    },
  };

  function initExplorer() {
    const tabsContainer = document.getElementById('explorerTabs');
    const methodEl = document.getElementById('explorerMethod');
    const pathEl = document.getElementById('explorerEndpoint');
    const statusEl = document.getElementById('explorerStatus');
    const reqEl = document.getElementById('explorerRequestCode');
    const resEl = document.getElementById('explorerResponseCode');
    const copyBtn = document.getElementById('copyExplorerBtn');

    if (!tabsContainer || !reqEl) return;

    let currentCategory = 'messages';
    let currentTab = 'sms';
    let currentLang = 'node';

    function renderTabs() {
      const cat = EXPLORER_DATA[currentCategory];
      tabsContainer.innerHTML = '';

      cat.tabs.forEach((tab) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.role = 'tab';
        btn.className = 'channel-tab explorer-tab';
        if (tab.soon) {
          btn.classList.add('is-soon');
          btn.innerHTML = `<span>${tab.label}</span><span class="soon-tag">Soon</span>`;
        } else {
          btn.textContent = tab.label;
          if (tab.id === currentTab) {
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
          } else {
            btn.setAttribute('aria-selected', 'false');
          }
          btn.addEventListener('click', () => {
            currentTab = tab.id;
            renderTabs();
            syncExplorerCode();
          });
        }
        tabsContainer.appendChild(btn);
      });
    }

    function syncExplorerCode() {
      const cat = EXPLORER_DATA[currentCategory];
      const ep = cat.endpoints[currentTab] || Object.values(cat.endpoints)[0];
      const snippet = ep[currentLang] || ep.node;

      methodEl.textContent = ep.method;
      pathEl.textContent = ep.path;
      statusEl.textContent = ep.status;
      reqEl.innerHTML = snippet.html;
      resEl.innerHTML = ep.response;
    }

    document.querySelectorAll('[data-category]').forEach((tile) => {
      tile.addEventListener('click', () => {
        currentCategory = tile.dataset.category;
        const firstTab = EXPLORER_DATA[currentCategory].tabs.find((t) => !t.soon);
        currentTab = firstTab ? firstTab.id : '';

        document.querySelectorAll('[data-category]').forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tile.classList.add('active');
        tile.setAttribute('aria-selected', 'true');

        renderTabs();
        syncExplorerCode();
      });
    });

    document.querySelectorAll('[data-explorer-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentLang = btn.dataset.explorerLang;
        document.querySelectorAll('[data-explorer-lang]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        syncExplorerCode();
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const cat = EXPLORER_DATA[currentCategory];
        const ep = cat.endpoints[currentTab] || Object.values(cat.endpoints)[0];
        const snippet = ep[currentLang] || ep.node;
        try {
          await navigator.clipboard.writeText(snippet.raw);
        } catch (_) {
          // Fallback ignored
        }
        copyBtn.classList.add('copied');
        setTimeout(() => copyBtn.classList.remove('copied'), 1500);
      });
    }

    renderTabs();
    syncExplorerCode();
  }

  /* ========================================================================
     4. Scroll-Pinned Interactive Steps Vertical Timeline
     ======================================================================== */
  function initStepsTimeline() {
    const section = document.getElementById('steps');
    const sticky = section ? section.querySelector('.steps-sticky') : null;
    const timeline = document.getElementById('stepsTimeline');
    const spine = timeline ? timeline.querySelector('.steps-spine') : null;
    const beam = document.getElementById('stepsSpineBeam');
    const pill = document.getElementById('stepsActivePill');
    if (!section || !sticky || !timeline || !spine || !beam || !pill) return;

    const rows = Array.from(timeline.querySelectorAll('.step-row'));
    if (rows.length === 0) return;

    const STICKY_TOP = 52;
    const STEP_SHIFTS = [0, -28, -46];
    let activeIndex = -1;
    let ticking = false;

    function isPinnedMode() {
      const scrollable = section.offsetHeight - (window.innerHeight - STICKY_TOP);
      return scrollable > 80;
    }

    function syncVisuals() {
      const idx = Math.max(0, activeIndex);
      const activeRow = rows[idx];
      if (!activeRow) return;

      // Shift the pinned view slightly upward once scroll crosses Day 1
      const shiftY = isPinnedMode() ? (STEP_SHIFTS[idx] || 0) : 0;
      sticky.style.transform = `translate3d(0, ${shiftY}px, 0)`;

      // Glide the green highlight pill to the active card
      pill.style.transform = `translate3d(0, ${activeRow.offsetTop}px, 0)`;
      pill.style.height = `${activeRow.offsetHeight}px`;

      // Glide the glowing emerald spine beam to the active node
      const node = activeRow.querySelector('.step-spine-node');
      if (!node) return;

      const spineRect = spine.getBoundingClientRect();
      const nodeRect = node.getBoundingClientRect();
      const nodeCenterY = nodeRect.top + nodeRect.height * 0.5 - spineRect.top;
      const spineHeight = spineRect.height;

      if (idx === rows.length - 1) {
        const upHeight = Math.min(96, Math.max(0, nodeCenterY));
        beam.style.height = `${upHeight}px`;
        beam.style.top = `${Math.max(0, nodeCenterY - upHeight)}px`;
        beam.style.background =
          'linear-gradient(0deg, rgba(255, 255, 255, 0.92) 0%, var(--emerald) 38%, rgba(74, 222, 128, 0.25) 75%, rgba(74, 222, 128, 0) 100%)';
      } else {
        const downHeight = Math.min(112, Math.max(56, spineHeight - nodeCenterY));
        beam.style.height = `${downHeight}px`;
        beam.style.top = `${Math.max(0, nodeCenterY)}px`;
        beam.style.background =
          'linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, var(--emerald) 38%, rgba(74, 222, 128, 0.25) 75%, rgba(74, 222, 128, 0) 100%)';
      }
    }

    function setActive(index) {
      if (index === activeIndex) return;
      activeIndex = index;
      rows.forEach((row, i) => {
        row.classList.toggle('is-active', i === index);
      });
      syncVisuals();
    }

    function updateFromScroll() {
      ticking = false;
      if (!isPinnedMode()) {
        if (activeIndex === -1) setActive(0);
        return;
      }

      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - (window.innerHeight - STICKY_TOP));
      const scrolled = STICKY_TOP - rect.top;
      const progress = Math.max(0, Math.min(1, scrolled / scrollable));

      const nextIndex = Math.min(rows.length - 1, Math.floor(progress * rows.length));
      setActive(nextIndex);
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateFromScroll);
      }
    }

    function jumpToStep(index) {
      if (!isPinnedMode()) {
        setActive(index);
        return;
      }

      const scrollable = Math.max(1, section.offsetHeight - (window.innerHeight - STICKY_TOP));
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      // Target the center of the selected step's scroll band
      const bandCenter = (index + 0.5) / rows.length;
      const targetY = sectionTop - STICKY_TOP + bandCenter * scrollable;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }

    rows.forEach((row, index) => {
      row.addEventListener('click', () => jumpToStep(index));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          jumpToStep(index);
        }
      });
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      updateFromScroll();
      syncVisuals();
    });
    window.addEventListener('load', syncVisuals);

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => syncVisuals());
      ro.observe(timeline);
    }

    // Initialize immediately on load
    setActive(0);
    requestAnimationFrame(() => {
      updateFromScroll();
      syncVisuals();
    });
  }

  /* ========================================================================
     5. Interactive Migration Comparison Table (From Twilio / From GoHighLevel)
     ======================================================================== */
  const COMPARE_DATA = {
    twilio: {
      heading: 'On Twilio',
      rows: [
        {
          feature: 'Registration',
          legacy: 'About six API steps, and you write the campaign',
          ready: 'One call, and we file the rest',
        },
        {
          feature: 'Opt-in page',
          legacy: 'You build and host it',
          ready: 'We host it for you',
        },
        {
          feature: 'Numbers',
          legacy: 'Twilio numbers',
          ready: 'New numbers today, or we port yours',
        },
        {
          feature: 'Sending number',
          legacy: 'A Messaging Service you set up and tune',
          ready: 'Local number matching, an add-on you switch on in Numbers',
        },
        {
          feature: 'Webhooks',
          legacyHtml: '<code class="compare-inline-code">StatusCallback</code>, plus a URL on each number',
          ready: 'One webhook for every message event',
        },
        {
          feature: 'Compliance',
          legacy: 'STOP keywords handled',
          ready: 'Every text checked before it sends',
        },
        {
          feature: 'Testing',
          legacy: 'Test credentials with magic numbers',
          ready: 'Test keys that even simulate registration',
        },
        {
          feature: 'Billing',
          legacy: 'You bill your users yourself',
          ready: "Set each user's price, and we bill it through your Stripe or Whop",
        },
        {
          feature: 'Support',
          legacy: 'Tickets and chat',
          ready: "A shared Slack channel with our team, once you're onboarded",
        },
      ],
    },
    ghl: {
      heading: 'On GoHighLevel',
      rows: [
        {
          feature: 'Registration',
          legacy: 'Manual LC Phone forms inside each sub-account',
          ready: 'One call, and we file the rest',
        },
        {
          feature: 'Opt-in page',
          legacy: 'Built in Funnels per sub-account',
          ready: 'We host it for you',
        },
        {
          feature: 'Numbers',
          legacy: 'LC Phone numbers tied to GoHighLevel',
          ready: 'New numbers today, or we port yours',
        },
        {
          feature: 'Sending number',
          legacy: 'One default number per location',
          ready: 'Local number matching, an add-on you switch on in Numbers',
        },
        {
          feature: 'Webhooks',
          legacy: 'Workflow webhooks configured per sub-account',
          ready: 'One webhook for every message event',
        },
        {
          feature: 'Compliance',
          legacy: 'Basic opt-out keywords and manual DND',
          ready: 'Every text checked before it sends',
        },
        {
          feature: 'Testing',
          legacy: 'Test against live sub-accounts',
          ready: 'Test keys that even simulate registration',
        },
        {
          feature: 'Billing',
          legacy: 'Rebilling locked to GHL SaaS Mode',
          ready: "Set each user's price, and we bill it through your Stripe or Whop",
        },
        {
          feature: 'Support',
          legacy: 'Tickets and chat',
          ready: "A shared Slack channel with our team, once you're onboarded",
        },
      ],
    },
  };

  function initCompareTable() {
    const tabs = Array.from(document.querySelectorAll('[data-compare-source]'));
    const headingEl = document.getElementById('compareLegacyHeading');
    const bodyEl = document.getElementById('compareTableBody');
    if (tabs.length === 0 || !headingEl || !bodyEl) return;

    function renderSource(sourceKey) {
      const data = COMPARE_DATA[sourceKey];
      if (!data) return;

      headingEl.textContent = data.heading;
      bodyEl.innerHTML = data.rows
        .map(
          (row) => `
            <div class="compare-row" role="row">
              <div class="compare-cell compare-col-feature" role="rowheader">${row.feature}</div>
              <div class="compare-cell compare-col-legacy" data-legacy-label="${data.heading}" role="cell">${row.legacyHtml || row.legacy}</div>
              <div class="compare-cell compare-col-ready" role="cell">${row.ready}</div>
            </div>
          `
        )
        .join('');
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const source = tab.dataset.compareSource;
        tabs.forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle('active', isActive);
          t.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        renderSource(source);
      });
    });
  }

  /* ========================================================================
     6. Interactive FAQ Accordion
     ======================================================================== */
  function initFaqAccordion() {
    const list = document.getElementById('faqList');
    if (!list) return;

    const items = Array.from(list.querySelectorAll('.faq-item'));

    items.forEach((item) => {
      const trigger = item.querySelector('.faq-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', () => {
        const isOpen = item.classList.contains('is-open');

        // Close all items first (single-open accordion)
        items.forEach((other) => {
          other.classList.remove('is-open');
          const otherTrigger = other.querySelector('.faq-trigger');
          if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
        });

        // Open clicked item if it wasn't already open
        if (!isOpen) {
          item.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ========================================================================
     7. Mobile Navigation Drawer
     ======================================================================== */
  function initMobileMenu() {
    const btn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileNavDrawer');
    if (!btn || !drawer) return;

    function setOpen(open) {
      btn.classList.toggle('is-open', open);
      drawer.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    }

    btn.addEventListener('click', () => {
      setOpen(!drawer.classList.contains('is-open'));
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        setOpen(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 680 && drawer.classList.contains('is-open')) {
        setOpen(false);
      }
    });
  }

  /* ========================================================================
     8. Boot
     ======================================================================== */
  function start() {
    initMobileMenu();
    initPlayground();
    initExplorer();
    initStepsTimeline();
    initCompareTable();
    initFaqAccordion();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    requestAnimationFrame(renderDots);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
