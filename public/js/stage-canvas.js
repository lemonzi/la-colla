/**
 * 60fps Canvas 2D Barcelona Festa Major Silkscreen Stage (shown during active gameplay).
 * Warm Mediterranean twilight sky, crescent/full moon with riso halos, Sagrada Família
 * openwork spires & lit Eixample windows, swaying garlandes with warm revetlla bulbs,
 * terracotta plaza with spotlight, and detailed Castellers (camisa, faixa, pantalons blancs).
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
    this.height = 112;

    this.targetTier = 1;
    this.displayTier = 1;
    this.heat = 20;
    this.wobbleAmp = 0;
    this.wobblePhase = 0;

    this.reducedMotion = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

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
      img.data[i + 3] = 22;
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
    if (this.reducedMotion) return;
    const cx = this.width * 0.5;
    const cy = this.height * 0.42;
    if (kind === 'wobble') {
      this.wobbleAmp = 1.0;
      return;
    }
    const count = kind === 'fireworks' ? 40 : 20;
    const palette = ['#F5B700', '#E03A2B', '#FFFBF2', '#3B82F6', '#22C55E'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 42 + Math.random() * (kind === 'fireworks' ? 135 : 84);
      this.sparks.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 32,
        life: 0.7 + Math.random() * 0.65,
        maxLife: 1.35,
        size: 2.0 + Math.random() * 2.4,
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

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  update(dt) {
    this.displayTier += (this.targetTier - this.displayTier) * Math.min(1, dt * 5.5);
    this.wobblePhase += dt * 11;
    this.wobbleAmp = Math.max(0, this.wobbleAmp - dt * 1.45);

    if (!this.reducedMotion && this.sparks.length < 24 && Math.random() < (0.1 + this.heat * 0.0025)) {
      this.sparks.push({
        x: Math.random() * this.width,
        y: this.height - 10,
        vx: (Math.random() - 0.5) * 14,
        vy: -(18 + Math.random() * 26),
        life: 1.1 + Math.random() * 0.9,
        maxLife: 2.0,
        size: 1.3 + Math.random() * 1.6,
        color: Math.random() > 0.35 ? '#F5B700' : '#E03A2B'
      });
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 36 * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  draw(t) {
    if (this.canvas.offsetParent === null) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const animT = this.reducedMotion ? 0 : t;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Mediterranean Festa Major twilight sky (deep velvety indigo -> warm coral glow)
    const hot = this.heat > 60;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#121E3D');
    sky.addColorStop(0.55, hot ? '#5B2235' : '#1E3C66');
    sky.addColorStop(0.88, hot ? '#C94C2E' : '#BA633E');
    sky.addColorStop(1, '#D97B48');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Warm radial festival horizon spotlight behind the Castell
    const spot = ctx.createRadialGradient(w * 0.5, h - 18, 6, w * 0.5, h - 18, Math.max(w * 0.38, 120));
    spot.addColorStop(0, hot ? 'rgba(245, 183, 0, 0.34)' : 'rgba(255, 226, 148, 0.24)');
    spot.addColorStop(0.55, 'rgba(224, 58, 43, 0.08)');
    spot.addColorStop(1, 'rgba(224, 58, 43, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    // 3. Full Festa Major Moon with concentric risograph halo rings (clear upper-right!)
    const moonX = w * 0.84;
    const moonY = Math.max(26, h * 0.28);
    const moonR = Math.max(10, Math.min(18, h * 0.11));
    ctx.fillStyle = 'rgba(245, 183, 0, 0.12)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 184, 0.18)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF4C8';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    // Subtle moon crater accent
    ctx.fillStyle = 'rgba(217, 155, 58, 0.22)';
    ctx.beginPath();
    ctx.arc(moonX - moonR * 0.25, moonY - moonR * 0.15, moonR * 0.24, 0, Math.PI * 2);
    ctx.arc(moonX + moonR * 0.28, moonY + moonR * 0.24, moonR * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // 4. Twinkling Mediterranean stars (small 4-point sparkles + dots)
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 73.7 + 19) % w);
      const sy = ((i * 19.3 + 7) % (h * 0.44)) + 6;
      const distMoon = Math.hypot(sx - moonX, sy - moonY);
      if (distMoon < moonR * 1.9) continue;
      const pulse = posMod(animT * 0.65 + i * 0.41, 1);
      const alpha = 0.45 + Math.sin(pulse * Math.PI) * 0.5;
      ctx.fillStyle = `rgba(255, 251, 242, ${alpha.toFixed(2)})`;
      if (i % 4 === 0) {
        const sr = 2.1 + Math.sin(pulse * Math.PI) * 0.9;
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr);
        ctx.lineTo(sx + sr * 0.35, sy - sr * 0.35);
        ctx.lineTo(sx + sr, sy);
        ctx.lineTo(sx + sr * 0.35, sy + sr * 0.35);
        ctx.lineTo(sx, sy + sr);
        ctx.lineTo(sx - sr * 0.35, sy + sr * 0.35);
        ctx.lineTo(sx - sr, sy);
        ctx.lineTo(sx - sr * 0.35, sy - sr * 0.35);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, 0.9 + Math.sin(pulse * Math.PI) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Barcelona skyline: Sagrada Família towers + Eixample buildings + Montjuïc dome
    const floorY = h - 18;
    this.drawBarcelonaSkyline(ctx, w, h, floorY);

    // 6. Swaying Festa Major garlandes with glowing warm revetlla bulbs!
    this.drawGarlandes(ctx, w, h, animT);

    // 7. Terracotta Plaça floor with paving line & ink edge
    ctx.fillStyle = '#D4663E';
    ctx.fillRect(0, floorY, w, 18);
    ctx.fillStyle = '#BA512E';
    ctx.fillRect(0, floorY + 11, w, 7);
    ctx.fillStyle = '#16121A';
    ctx.fillRect(0, floorY, w, 2);

    // 8. Distant cheering Festa Major plaza silhouettes flanking the Castell
    this.drawCrowdFlanks(ctx, w, floorY);

    // 9. Live reactive Castell tower (centerpiece!)
    this.drawCastell(ctx, w * 0.5, floorY + 2, animT);

    // 10. Festive sparks & correfoc embers
    for (const s of this.sparks) {
      const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(0.5, s.size * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 11. Subtle silkscreen paper grain
    if (this.grainPattern) {
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = this.grainPattern;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  drawBarcelonaSkyline(ctx, w, h, floorY) {
    const scale = Math.min(1.5, Math.max(0.85, h / 118));

    // Distant warm-navy mountain ridge (Collserola / Montjuïc)
    ctx.fillStyle = '#19294A';
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.quadraticCurveTo(w * 0.16, floorY - 34 * scale, w * 0.34, floorY - 18 * scale);
    ctx.quadraticCurveTo(w * 0.58, floorY - 10 * scale, w * 0.82, floorY - 28 * scale);
    ctx.quadraticCurveTo(w * 0.93, floorY - 35 * scale, w, floorY - 22 * scale);
    ctx.lineTo(w, floorY);
    ctx.closePath();
    ctx.fill();

    // Foreground Barcelona architecture silhouette
    ctx.fillStyle = '#141B30';

    // Left: Eixample corner block + Sagrada Família 4 curved modernist towers
    const sfBaseX = w * 0.05;
    const sfW = Math.min(96, w * 0.24);
    // Base facade
    ctx.fillRect(0, floorY - 24 * scale, w * 0.27, 24 * scale);

    // 4 iconic tapered modernist bell towers with pinnacle caps
    const towers = [
      { rx: 0.14, tw: 0.12, th: 50 },
      { rx: 0.34, tw: 0.14, th: 64 },
      { rx: 0.58, tw: 0.14, th: 62 },
      { rx: 0.78, tw: 0.12, th: 48 }
    ];
    for (const tw of towers) {
      const tx = sfBaseX + tw.rx * sfW;
      const bw = Math.max(6, tw.tw * sfW);
      const th = tw.th * scale;
      ctx.beginPath();
      ctx.moveTo(tx - bw * 0.55, floorY - 20 * scale);
      ctx.quadraticCurveTo(tx - bw * 0.42, floorY - 20 * scale - th * 0.65, tx, floorY - 20 * scale - th);
      ctx.quadraticCurveTo(tx + bw * 0.42, floorY - 20 * scale - th * 0.65, tx + bw * 0.55, floorY - 20 * scale);
      ctx.closePath();
      ctx.fill();
      // Tiny golden finial dot on each pinnacle
      ctx.fillStyle = '#F5B700';
      ctx.beginPath();
      ctx.arc(tx, floorY - 20 * scale - th - 1.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141B30';
    }
    // Central rose window glow on Sagrada Família facade
    ctx.fillStyle = 'rgba(245, 183, 0, 0.55)';
    ctx.beginPath();
    ctx.arc(sfBaseX + sfW * 0.46, floorY - 22 * scale, 2.6 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Right: Eixample buildings + Palau Nacional / Gothic belltower dome
    ctx.fillStyle = '#141B30';
    const rStart = w * 0.72;
    ctx.fillRect(rStart, floorY - 26 * scale, w - rStart, 26 * scale);
    ctx.fillRect(w * 0.78, floorY - 38 * scale, w * 0.11, 14 * scale);
    // Dome
    ctx.beginPath();
    ctx.arc(w * 0.835, floorY - 38 * scale, w * 0.042, Math.PI, 0);
    ctx.fill();
    // Belltower spire on far right
    ctx.fillRect(w * 0.91, floorY - 46 * scale, w * 0.055, 22 * scale);

    // Warm lit apartment windows in Eixample blocks
    const winPositions = [
      [w * 0.025, floorY - 17 * scale],
      [w * 0.048, floorY - 17 * scale],
      [w * 0.225, floorY - 16 * scale],
      [w * 0.245, floorY - 16 * scale],
      [w * 0.745, floorY - 18 * scale],
      [w * 0.768, floorY - 18 * scale],
      [w * 0.805, floorY - 28 * scale],
      [w * 0.835, floorY - 28 * scale],
      [w * 0.865, floorY - 28 * scale],
      [w * 0.93, floorY - 36 * scale],
      [w * 0.93, floorY - 20 * scale],
      [w * 0.968, floorY - 18 * scale]
    ];
    ctx.fillStyle = 'rgba(255, 226, 138, 0.72)';
    for (const [wx, wy] of winPositions) {
      ctx.fillRect(wx, wy, 2.8, 4.2);
    }
  }

  drawGarlandes(ctx, w, h, t) {
    const colors = ['#F5B700', '#E03A2B', '#FFFBF2', '#2E7CF6'];
    const baseY = Math.max(8, h * 0.08);
    const sag = Math.min(24, h * 0.17) + Math.sin(t * 1.4) * 1.6;

    // Cable line
    ctx.strokeStyle = 'rgba(255, 251, 242, 0.5)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-4, baseY);
    ctx.quadraticCurveTo(w * 0.5, baseY + sag, w + 4, baseY);
    ctx.stroke();

    const flags = Math.max(12, Math.round(w / 28));
    for (let i = 1; i < flags; i++) {
      const u = i / flags;
      const x = u * w;
      const y = baseY + 4 * u * (1 - u) * sag;

      // Crisp triangular Festa Major pennant
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(x - 5.5, y);
      ctx.lineTo(x + 5.5, y);
      ctx.lineTo(x + Math.sin(t * 2 + i) * 1.4, y + 9.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(22, 18, 26, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Glowing warm revetlla bulb every 2nd pennant
      if (i % 2 === 1) {
        const glow = 0.55 + Math.sin(t * 2.8 + i * 1.1) * 0.25;
        ctx.fillStyle = `rgba(255, 232, 148, ${(glow * 0.35).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y + 1, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5C2';
        ctx.beginPath();
        ctx.arc(x, y + 1, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawCrowdFlanks(ctx, w, floorY) {
    ctx.fillStyle = 'rgba(22, 18, 26, 0.36)';
    const leftCount = 5;
    for (let i = 0; i < leftCount; i++) {
      const cx = w * 0.14 + i * 11;
      const ch = 6 + (i % 2) * 2;
      ctx.beginPath();
      ctx.arc(cx, floorY - ch, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 2.6, floorY - ch + 2, 5.2, ch - 2);
    }
    for (let i = 0; i < leftCount; i++) {
      const cx = w * 0.76 + i * 11;
      const ch = 6 + ((i + 1) % 2) * 2;
      ctx.beginPath();
      ctx.arc(cx, floorY - ch, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 2.6, floorY - ch + 2, 5.2, ch - 2);
    }
  }

  drawCastell(ctx, baseX, baseY, t) {
    const tiers = Math.max(0, Math.round(this.displayTier));
    const sway = Math.sin(t * 1.9) * (0.014 + this.displayTier * 0.0028)
      + Math.sin(this.wobblePhase) * this.wobbleAmp * 0.14;

    ctx.save();
    ctx.translate(baseX, baseY);

    // Pinya base (castellers packed tight with white trousers, black faixa, crisp outlines)
    for (let i = -3; i <= 3; i++) {
      const px = i * 10.5;
      // White pantalons base
      ctx.fillStyle = '#FFFBF2';
      ctx.fillRect(px - 4.5, -5.5, 9, 5.5);
      // Shirt (camisa)
      ctx.fillStyle = i % 2 === 0 ? '#1957A6' : '#E03A2B';
      ctx.beginPath();
      ctx.roundRect(px - 5.2, -13, 10.4, 8.5, [3, 3, 1, 1]);
      ctx.fill();
      ctx.strokeStyle = '#16121A';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Black faixa (sash)
      ctx.fillStyle = '#16121A';
      ctx.fillRect(px - 5, -6, 10, 2.1);
      // Head
      ctx.fillStyle = '#FAD7B0';
      ctx.beginPath();
      ctx.arc(px, -16, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#16121A';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    const availH = Math.max(48, this.height - 40);
    const tierH = Math.max(6.4, Math.min(9.5, availH / 10.2));
    let curY = -17.5;
    const shirtColors = ['#E03A2B', '#1957A6', '#F5B700', '#197A54'];

    for (let level = 1; level <= tiers; level++) {
      ctx.rotate(sway * 0.24);
      const peopleInRow = level <= 3 ? 3 : level <= 7 ? 2 : 1;
      const spread = peopleInRow === 3 ? 10 : peopleInRow === 2 ? 6.8 : 0;

      for (let k = 0; k < peopleInRow; k++) {
        const offsetX = peopleInRow === 1 ? 0 : (k - (peopleInRow - 1) / 2) * spread * 1.4;
        const shirt = level === 10 ? '#F5B700' : shirtColors[(level + k) % shirtColors.length];

        // White trousers strip
        ctx.fillStyle = '#FFFBF2';
        ctx.fillRect(offsetX - 3.6, curY - 2.6, 7.2, 2.6);

        // Camisa torso with crisp ink outline
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.roundRect(offsetX - 4.4, curY - tierH, 8.8, tierH - 2, [2.5, 2.5, 1, 1]);
        ctx.fill();
        ctx.strokeStyle = '#16121A';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Black faixa
        ctx.fillStyle = '#16121A';
        ctx.fillRect(offsetX - 4.2, curY - 3.4, 8.4, 1.7);

        // Head
        ctx.fillStyle = '#FAD7B0';
        ctx.beginPath();
        ctx.arc(offsetX, curY - tierH - 2.3, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#16121A';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Enxaneta helmet & L'ALETA (raised victorious arm at tier 10!)
        if (level === 10) {
          ctx.fillStyle = '#1957A6';
          ctx.beginPath();
          ctx.arc(offsetX, curY - tierH - 2.7, 2.5, Math.PI, 0);
          ctx.fill();
          ctx.strokeStyle = '#F5B700';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(offsetX + 3.2, curY - tierH + 1);
          ctx.lineTo(offsetX + 9.5, curY - tierH - 8);
          ctx.stroke();
        }
      }
      curY -= tierH + 0.9;
    }

    ctx.restore();
  }
}
