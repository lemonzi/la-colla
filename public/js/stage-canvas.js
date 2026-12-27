/**
 * 60fps Canvas 2D Barcelona Festa Major Silkscreen Stage (shown during active gameplay).
 * Warm Mediterranean navy twilight, swaying Festa Major garlandes, Sagrada Família silhouette,
 * terracotta plaza, and reactive Castell tower.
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
    this.height = 128;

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
      img.data[i + 3] = 24;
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
    const palette = ['#F5B700', '#E03A2B', '#FFFBF2', '#1957A6', '#197A54'];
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
        size: 2.2 + Math.random() * 2.6,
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

    if (this.sparks.length < 28 && Math.random() < (0.14 + this.heat * 0.003)) {
      this.sparks.push({
        x: Math.random() * this.width,
        y: this.height + 4,
        vx: (Math.random() - 0.5) * 16,
        vy: -(20 + Math.random() * 32),
        life: 1.3 + Math.random() * 1.0,
        maxLife: 2.3,
        size: 1.4 + Math.random() * 1.8,
        color: Math.random() > 0.4 ? '#F5B700' : '#E03A2B'
      });
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 38 * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  draw(t) {
    if (this.canvas.offsetParent === null) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Rich Mediterranean twilight silkscreen sky (deep indigo -> warm coral horizon)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#162447');
    grad.addColorStop(0.58, this.heat > 60 ? '#6E2634' : '#1F4068');
    grad.addColorStop(1, this.heat > 60 ? '#D95333' : '#C86D44');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm golden moon
    const moonX = w * 0.8;
    const moonY = h * 0.34;
    ctx.fillStyle = 'rgba(245, 183, 0, 0.25)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF3C4';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 13, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars (safe positive modulo)
    for (let i = 0; i < 12; i++) {
      const sx = ((i * 71.3) % w);
      const sy = ((i * 23.7) % (h * 0.48)) + 8;
      const pulse = posMod(t * 0.8 + i * 0.37, 1);
      const rad = 0.8 + Math.sin(pulse * Math.PI) * 1.1;
      ctx.fillStyle = 'rgba(255, 251, 242, 0.72)';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.2, rad), 0, Math.PI * 2);
      ctx.fill();
    }

    // Swaying Festa Major garlandes (string flags across the plaza!)
    this.drawGarlandes(ctx, w, t);

    // Warm terracotta/navy Barcelona skyline (Sagrada Família + Eixample arches)
    ctx.fillStyle = '#181E34';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h - 34);
    ctx.lineTo(w * 0.07, h - 34);
    ctx.lineTo(w * 0.10, h - 74);
    ctx.lineTo(w * 0.13, h - 38);
    ctx.lineTo(w * 0.16, h - 86);
    ctx.lineTo(w * 0.19, h - 40);
    ctx.lineTo(w * 0.22, h - 68);
    ctx.lineTo(w * 0.25, h - 32);
    ctx.lineTo(w * 0.73, h - 32);
    ctx.lineTo(w * 0.77, h - 50);
    ctx.lineTo(w * 0.85, h - 50);
    ctx.lineTo(w * 0.88, h - 62);
    ctx.lineTo(w * 0.92, h - 38);
    ctx.lineTo(w, h - 38);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Warm terracotta plaza floor
    const floorY = h - 18;
    ctx.fillStyle = '#D96B43';
    ctx.fillRect(0, floorY, w, 18);
    ctx.fillStyle = '#16121A';
    ctx.fillRect(0, floorY, w, 2);

    // Live reactive Castell tower
    this.drawCastell(ctx, w * 0.5, floorY + 2, t);

    // Sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(0.5, s.size * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (this.grainPattern) {
      ctx.globalAlpha = 0.04;
      ctx.fillStyle = this.grainPattern;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  drawGarlandes(ctx, w, t) {
    const colors = ['#F5B700', '#E03A2B', '#FFFBF2', '#1957A6'];
    const baseY = 34;
    const sag = 13 + Math.sin(t * 1.4) * 2;
    ctx.strokeStyle = 'rgba(255, 251, 242, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(w * 0.5, baseY + sag, w, baseY);
    ctx.stroke();

    const flags = 13;
    for (let i = 1; i < flags; i++) {
      const u = i / flags;
      const x = u * w;
      const y = baseY + 4 * u * (1 - u) * sag;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.lineTo(x + Math.sin(t * 2 + i) * 1.5, y + 8.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawCastell(ctx, baseX, baseY, t) {
    const tiers = Math.max(0, Math.round(this.displayTier));
    const sway = Math.sin(t * 1.9) * (0.015 + this.displayTier * 0.003)
      + Math.sin(this.wobblePhase) * this.wobbleAmp * 0.14;

    ctx.save();
    ctx.translate(baseX, baseY);

    // Pinya base
    for (let i = -3; i <= 3; i++) {
      const px = i * 10.5;
      ctx.fillStyle = i % 2 === 0 ? '#1957A6' : '#E03A2B';
      ctx.beginPath();
      ctx.roundRect(px - 5.5, -12, 11, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#FAD7B0';
      ctx.beginPath();
      ctx.arc(px, -15, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const tierH = Math.max(6.2, Math.min(8.2, (this.height - 54) / 10.5));
    let curY = -16;
    const shirtColors = ['#E03A2B', '#1957A6', '#F5B700', '#197A54'];
    for (let level = 1; level <= tiers; level++) {
      ctx.rotate(sway * 0.25);
      const peopleInRow = level <= 3 ? 3 : level <= 7 ? 2 : 1;
      const spread = peopleInRow === 3 ? 10 : peopleInRow === 2 ? 6.5 : 0;

      for (let k = 0; k < peopleInRow; k++) {
        const offsetX = peopleInRow === 1 ? 0 : (k - (peopleInRow - 1) / 2) * spread * 1.4;
        ctx.fillStyle = level === 10 ? '#F5B700' : shirtColors[(level + k) % shirtColors.length];
        ctx.beginPath();
        ctx.roundRect(offsetX - 4.2, curY - tierH, 8.4, tierH - 0.8, 2.5);
        ctx.fill();
        ctx.fillStyle = '#16121A';
        ctx.fillRect(offsetX - 4.2, curY - 3, 8.4, 1.8);
        ctx.fillStyle = '#FAD7B0';
        ctx.beginPath();
        ctx.arc(offsetX, curY - tierH - 2.1, 2.3, 0, Math.PI * 2);
        ctx.fill();

        if (level === 10) {
          ctx.strokeStyle = '#F5B700';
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
