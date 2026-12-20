/**
 * ready. — Interactive Dot-Matrix Background & Live API Code Playground
 */

(() => {
  'use strict';

  /* ========================================================================
     1. Interactive Dot-Matrix Background Canvas
     ======================================================================== */
  const canvas = document.getElementById('dotMatrixCanvas');
  const ctx = canvas.getContext('2d');
  const frameEl = document.getElementById('pageFrame');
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
          col: c,
          row: r,
        });
      }
    }

    // Seed the signature glowing emerald dot on the left-mid hero (matching Screenshot 1)
    const targetX = width * 0.085;
    const targetY = 286;
    let closest = null;
    let minD = Infinity;
    for (let i = 0; i < dots.length; i++) {
      const d = Math.hypot(dots[i].bx - targetX, dots[i].by - targetY);
      if (d < minD) {
        minD = d;
        closest = dots[i];
      }
    }
    if (closest) {
      closest.pinnedHero = true;
      closest.ambient = 1.0;
    }
  }

  function resizeCanvas() {
    const rect = frameEl.getBoundingClientRect();
    width = Math.max(320, Math.round(rect.width));
    height = Math.max(600, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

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
    pointer.active = nx >= -80 && nx <= width + 80 && ny >= -80 && ny <= height + 80;

    // Subtle interactive emerald underglow shift on the code card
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
    // Only spawn background ripple if clicking outside buttons/links/inputs
    if (e.target.closest('button, a, pre, code')) return;
    const rect = frameEl.getBoundingClientRect();
    ripples.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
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
      const heroDots = dots.filter((d) => d.by < 560 && !d.pinnedHero);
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
      if (d.pinnedHero) {
        d.ambient = 0.82 + 0.18 * Math.sin(tick * 0.045);
      } else if (d.ambientDir === 1) {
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
        d.heat += (targetHeat - d.heat) * 0.36;
      } else {
        d.heat *= 0.935;
      }

      const energy = Math.max(d.heat, d.ambient);
      const px = d.bx + d.dx;
      const py = d.by + d.dy;

      // Vertical fade down the page so the dot matrix is crispest in the hero
      // and subtly recedes beside the code card
      const verticalFade = d.by < 580 ? 1 : Math.max(0.28, 1 - (d.by - 580) / 500);

      if (energy > 0.04) {
        // Soft emerald LED glow halo for lit dots
        const haloR = 2.8 + energy * 5.2;
        ctx.fillStyle = `rgba(74, 222, 128, ${(energy * 0.15).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp illuminated dot core
        const r = 1.05 + energy * 1.2;
        ctx.fillStyle = `rgba(94, 234, 138, ${(0.28 + energy * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        if (d.heat > 0.22) {
          hotDots.push({ x: px, y: py, e: d.heat });
        }
      } else {
        // Subtle resting dot matching the dark matrix in Screenshot 1
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.095 * verticalFade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.0, 0, Math.PI * 2);
        ctx.fill();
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
<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span><span class="tk-str">"https://api.tryready.com/v1/messages"</span><span class="tk-op">, {</span>
  <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
  <span class="tk-id">headers</span><span class="tk-op">: {</span>
    <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.READY_API_KEY</span><span class="tk-op">,</span>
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
const res = await fetch("https://api.tryready.com/v1/messages", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.READY_API_KEY,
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
        html: `<span class="tk-id">curl</span> <span class="tk-op">-X</span> <span class="tk-str">POST</span> <span class="tk-str">"https://api.tryready.com/v1/messages"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"X-API-Key: $READY_API_KEY"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Idempotency-Key: $(uuidgen)"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Content-Type: application/json"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-d</span> <span class="tk-op">'{</span>
    <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan, see you Thursday at 3pm."</span><span class="tk-op">,</span>
    <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}'</span>`,
        raw: `curl -X POST "https://api.tryready.com/v1/messages" \\
  -H "X-API-Key: $READY_API_KEY" \\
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
    <span class="tk-str">"https://api.tryready.com/v1/messages"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">={</span>
        <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">os.environ</span><span class="tk-op">[</span><span class="tk-str">"READY_API_KEY"</span><span class="tk-op">],</span>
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
    "https://api.tryready.com/v1/messages",
    headers={
        "X-API-Key": os.environ["READY_API_KEY"],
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
<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span><span class="tk-str">"https://api.tryready.com/v1/messages"</span><span class="tk-op">, {</span>
  <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
  <span class="tk-id">headers</span><span class="tk-op">: {</span>
    <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.READY_API_KEY</span><span class="tk-op">,</span>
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
const res = await fetch("https://api.tryready.com/v1/messages", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.READY_API_KEY,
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
        html: `<span class="tk-id">curl</span> <span class="tk-op">-X</span> <span class="tk-str">POST</span> <span class="tk-str">"https://api.tryready.com/v1/messages"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"X-API-Key: $READY_API_KEY"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Content-Type: application/json"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-d</span> <span class="tk-op">'{</span>
    <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Your receipt for Order #4821 is attached."</span><span class="tk-op">,</span>
    <span class="tk-key">"media_urls"</span><span class="tk-op">: [</span><span class="tk-str">"https://cdn.example.com/receipt-4821.png"</span><span class="tk-op">],</span>
    <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}'</span>`,
        raw: `curl -X POST "https://api.tryready.com/v1/messages" \\
  -H "X-API-Key: $READY_API_KEY" \\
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
    <span class="tk-str">"https://api.tryready.com/v1/messages"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">={</span><span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">os.environ</span><span class="tk-op">[</span><span class="tk-str">"READY_API_KEY"</span><span class="tk-op">]},</span>
    <span class="tk-id">json</span><span class="tk-op">={</span>
        <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
        <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Your receipt for Order #4821 is attached."</span><span class="tk-op">,</span>
        <span class="tk-key">"media_urls"</span><span class="tk-op">: [</span><span class="tk-str">"https://cdn.example.com/receipt-4821.png"</span><span class="tk-op">],</span>
        <span class="tk-key">"consent_attested"</span><span class="tk-op">:</span> <span class="tk-bool">True</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
<span class="tk-op">)</span>`,
        raw: `import os, uuid, httpx

res = httpx.post(
    "https://api.tryready.com/v1/messages",
    headers={"X-API-Key": os.environ["READY_API_KEY"]},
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
<span class="tk-kw">const</span> <span class="tk-id">res</span> <span class="tk-op">=</span> <span class="tk-kw">await</span> <span class="tk-id">fetch</span><span class="tk-op">(</span><span class="tk-str">"https://api.tryready.com/v1/messages"</span><span class="tk-op">, {</span>
  <span class="tk-id">method</span><span class="tk-op">:</span> <span class="tk-str">"POST"</span><span class="tk-op">,</span>
  <span class="tk-id">headers</span><span class="tk-op">: {</span>
    <span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">process.env.READY_API_KEY</span><span class="tk-op">,</span>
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
const res = await fetch("https://api.tryready.com/v1/messages", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.READY_API_KEY,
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
        html: `<span class="tk-id">curl</span> <span class="tk-op">-X</span> <span class="tk-str">POST</span> <span class="tk-str">"https://api.tryready.com/v1/messages"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"X-API-Key: $READY_API_KEY"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-H</span> <span class="tk-str">"Content-Type: application/json"</span> <span class="tk-op">\\</span>
  <span class="tk-op">-d</span> <span class="tk-op">'{</span>
    <span class="tk-key">"channel"</span><span class="tk-op">:</span> <span class="tk-str">"imessage"</span><span class="tk-op">,</span>
    <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
    <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan — your onboarding call starts in 10m."</span><span class="tk-op">,</span>
    <span class="tk-key">"fallback_sms"</span><span class="tk-op">:</span> <span class="tk-bool">true</span>
  <span class="tk-op">}'</span>`,
        raw: `curl -X POST "https://api.tryready.com/v1/messages" \\
  -H "X-API-Key: $READY_API_KEY" \\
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
    <span class="tk-str">"https://api.tryready.com/v1/messages"</span><span class="tk-op">,</span>
    <span class="tk-id">headers</span><span class="tk-op">={</span><span class="tk-key">"X-API-Key"</span><span class="tk-op">:</span> <span class="tk-id">os.environ</span><span class="tk-op">[</span><span class="tk-str">"READY_API_KEY"</span><span class="tk-op">]},</span>
    <span class="tk-id">json</span><span class="tk-op">={</span>
        <span class="tk-key">"channel"</span><span class="tk-op">:</span> <span class="tk-str">"imessage"</span><span class="tk-op">,</span>
        <span class="tk-key">"to"</span><span class="tk-op">:</span> <span class="tk-str">"+12125550199"</span><span class="tk-op">,</span>
        <span class="tk-key">"body"</span><span class="tk-op">:</span> <span class="tk-str">"Hi Jordan — your onboarding call starts in 10m."</span><span class="tk-op">,</span>
        <span class="tk-key">"fallback_sms"</span><span class="tk-op">:</span> <span class="tk-bool">True</span><span class="tk-op">,</span>
    <span class="tk-op">},</span>
<span class="tk-op">)</span>`,
        raw: `import os, httpx

res = httpx.post(
    "https://api.tryready.com/v1/messages",
    headers={"X-API-Key": os.environ["READY_API_KEY"]},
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
     3. Boot
     ======================================================================== */
  function start() {
    initPlayground();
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
