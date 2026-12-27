/**
 * 60fps Canvas 2D Barcelona Festa Major Skyline & Reactive Castell Tower Stage.
 * Renders warm risograph grain, Sagrada Família silhouette, growing Castell tiers,
 * Correfoc ember sparks, and wobble physics.
 */

function posMod(v, m = 1) {
  return (((v % m) + m) % m);
}

export class FestaStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = 390;
    this.height = 170;

    this.targetTier = 1;
    this.displayTier = 1;
    this.heat = 20;
    this.wobbleAmp = 0;
    this.wobblePhase = 0;

    this.sparks = [];
    this.grainPattern = this.buildGrainPattern();
    this.rafId = 0;
    this.lastTs = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.start();
  }

  buildGrainPattern() {
    const off = document.createElement('canvas');
    off.width = 96;
    off.height = 96;
    const octx = off.getContext('2d');
    const img = octx.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 28;
    }
    octx.putImageData(img, 0, 0);
    return this.ctx.createPattern(off, 'repeat');
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
  }

  setState({ castellTier = 1, escandol = 20 }) {
    this.targetTier = Math.max(0, Math.min(10, castellTier));
    this.heat = Math.max(0, Math.min(100, escandol));
  }

  burst(kind = 'sparks') {
    const cx = this.width * 0.5;
    const cy = this.height * 0.45;
    if (kind === 'wobble') {
      this.wobbleAmp = 1.0;
      return;
    }
    const count = kind === 'fireworks' ? 42 : 22;
    const palette = ['#F4B942', '#E05A2B', '#C82333', '#FAF3E0', '#2A6F97'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * (kind === 'fireworks' ? 145 : 90);
      this.sparks.push({
        x: cx + (Math.random() - 0.5) * 28,
        y: cy + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0.7 + Math.random() * 0.7,
        maxLife: 1.4,
        size: 2 + Math.random() * 2.8,
        color: palette[i % palette.length]
      });
    }
  }

  start() {
    if (this.rafId) return;
    const loop = (ts) => {
      const dt = Math.min(0.05, this.lastTs ? (ts - this.lastTs) / 1000 : 0.016);
      this.lastTs = ts;
      this.update(dt);
      this.draw(ts / 1000);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  update(dt) {
    this.displayTier += (this.targetTier - this.displayTier) * Math.min(1, dt * 5.5);
    this.wobblePhase += dt * 11;
    this.wobbleAmp = Math.max(0, this.wobbleAmp - dt * 1.4);

    // Ambient Correfoc embers rising from the bottom
    if (this.sparks.length < 36 && Math.random() < (0.18 + this.heat * 0.004)) {
      this.sparks.push({
        x: Math.random() * this.width,
        y: this.height + 4,
        vx: (Math.random() - 0.5) * 18,
        vy: -(22 + Math.random() * 36),
        life: 1.4 + Math.random() * 1.1,
        maxLife: 2.5,
        size: 1.3 + Math.random() * 1.8,
        color: Math.random() > 0.35 ? '#F4B942' : '#E05A2B'
      });
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 40 * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  draw(t) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Twilight Barcelona sky gradient warming with Escàndol heat
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#14101C');
    grad.addColorStop(0.62, this.heat > 60 ? '#3A1723' : '#23162B');
    grad.addColorStop(1, '#4C1D24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm Mediterranean moon / glowing festival lantern behind tower
    const moonX = w * 0.78;
    const moonY = h * 0.3;
    const moonGrad = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 54);
    moonGrad.addColorStop(0, 'rgba(244, 185, 66, 0.36)');
    moonGrad.addColorStop(1, 'rgba(244, 185, 66, 0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(250, 243, 224, 0.86)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 13, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars (safe positive modulo radii!)
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 73.1) % w);
      const sy = ((i * 29.7) % (h * 0.55)) + 6;
      const pulse = posMod(t * 0.8 + i * 0.37, 1);
      const rad = 0.7 + Math.sin(pulse * Math.PI) * 1.1;
      ctx.fillStyle = 'rgba(250, 243, 224, 0.55)';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.2, rad), 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant Barcelona skyline silhouette (Sagrada Família spires left, Barri Gòtic roofs right)
    ctx.fillStyle = '#18111E';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h - 38);
    ctx.lineTo(w * 0.08, h - 38);
    // Sagrada spires
    ctx.lineTo(w * 0.11, h - 84);
    ctx.lineTo(w * 0.14, h - 42);
    ctx.lineTo(w * 0.17, h - 98);
    ctx.lineTo(w * 0.20, h - 44);
    ctx.lineTo(w * 0.23, h - 78);
    ctx.lineTo(w * 0.26, h - 34);
    ctx.lineTo(w * 0.72, h - 34);
    // Montjuic / Gothic dome
    ctx.lineTo(w * 0.76, h - 54);
    ctx.lineTo(w * 0.84, h - 54);
    ctx.lineTo(w * 0.87, h - 68);
    ctx.lineTo(w * 0.91, h - 42);
    ctx.lineTo(w, h - 42);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Trencadís mosaic plaza floor strip
    const floorY = h - 18;
    const tileColors = ['#E05A2B', '#F4B942', '#2A6F97', '#C82333', '#FAF3E0'];
    const tileW = 20;
    for (let x = 0; x < w + tileW; x += tileW) {
      const idx = Math.floor(x / tileW);
      ctx.fillStyle = tileColors[idx % tileColors.length];
      ctx.globalAlpha = 0.26;
      ctx.fillRect(x + 1, floorY, tileW - 2, 18);
    }
    ctx.globalAlpha = 1;

    // Draw the live Reactive CASTELL (Human Tower!) centered
    this.drawCastell(ctx, w * 0.5, floorY + 2, t);

    // Draw sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(0.5, s.size * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Subtle offscreen paper/risograph grain
    if (this.grainPattern) {
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = this.grainPattern;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  drawCastell(ctx, baseX, baseY, t) {
    const tiers = Math.max(0, Math.round(this.displayTier));
    const sway = Math.sin(t * 1.9) * (0.015 + this.displayTier * 0.003)
      + Math.sin(this.wobblePhase) * this.wobbleAmp * 0.14;

    ctx.save();
    ctx.translate(baseX, baseY);

    // Pinya (the roaring crowd base!)
    ctx.fillStyle = '#2A6F97';
    for (let i = -3; i <= 3; i++) {
      const px = i * 11;
      ctx.beginPath();
      ctx.roundRect(px - 6, -13, 12, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#FAF3E0';
      ctx.beginPath();
      ctx.arc(px, -16, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#2A6F97' : '#C82333';
    }

    // Stacked Castell tiers (1..10) scaled cleanly below top HUD pills
    const tierH = Math.max(6.2, Math.min(8.2, (this.height - 54) / 10.5));
    let curY = -16;
    const shirtColors = ['#E05A2B', '#C82333', '#2A6F97', '#F4B942'];
    for (let level = 1; level <= tiers; level++) {
      ctx.rotate(sway * 0.25);
      const peopleInRow = level <= 3 ? 3 : level <= 7 ? 2 : 1;
      const spread = peopleInRow === 3 ? 10 : peopleInRow === 2 ? 6.5 : 0;

      for (let k = 0; k < peopleInRow; k++) {
        const offsetX = peopleInRow === 1 ? 0 : (k - (peopleInRow - 1) / 2) * spread * 1.4;
        // Shirt
        ctx.fillStyle = level === 10 ? '#F4B942' : shirtColors[(level + k) % shirtColors.length];
        ctx.beginPath();
        ctx.roundRect(offsetX - 4.2, curY - tierH, 8.4, tierH - 0.8, 2.5);
        ctx.fill();
        // Black faixa belt
        ctx.fillStyle = '#16111A';
        ctx.fillRect(offsetX - 4.2, curY - 3, 8.4, 1.8);
        // Head
        ctx.fillStyle = '#FAF3E0';
        ctx.beginPath();
        ctx.arc(offsetX, curY - tierH - 2.1, 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Enxaneta crown wave at Tier 10!
        if (level === 10) {
          ctx.strokeStyle = '#F4B942';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(offsetX + 3, curY - tierH + 1);
          ctx.lineTo(offsetX + 9, curY - tierH - 7);
          ctx.stroke();
        }
      }
      curY -= tierH + 0.8;
    }

    ctx.restore();
  }
}
