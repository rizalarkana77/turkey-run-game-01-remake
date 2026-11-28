// Gobble Gauntlet — all artwork is drawn here in canvas code.
// Pseudo-top-down view: the turkey runs toward the top of the screen,
// the world scrolls down. Three lanes, 960x720 canvas. No image
// files anywhere; every sprite below is paths and gradients.
'use strict';
const Art = (() => {
  const W = 960, H = 720;
  const LANES = [300, 480, 660];      // lane center x positions
  const LANE_W = 180;
  const TURKEY_Y = 520;               // turkey's fixed screen y
  const PPM = 26;                     // pixels per meter of scroll

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // ---------- background ----------
  const ZONE_GROUND = ['#7d4f2a', '#d9c9a3', '#33482f'];
  const ZONE_LANE = ['#8f5d33', '#e6d7b4', '#3d5738'];
  const ZONE_SIDE = ['#5c7a38', '#8a6f4d', '#22331f'];

  function background(ctx, zone, scrollPx, t) {
    // side ground
    ctx.fillStyle = ZONE_SIDE[zone];
    ctx.fillRect(0, 0, W, H);
    // playfield
    ctx.fillStyle = ZONE_GROUND[zone];
    ctx.fillRect(LANES[0] - LANE_W / 2, 0, LANE_W * 3, H);
    // lane tints
    ctx.fillStyle = ZONE_LANE[zone];
    ctx.fillRect(LANES[1] - LANE_W / 2, 0, LANE_W, H);
    // lane divider dashes scrolling down
    ctx.fillStyle = zone === 1 ? 'rgba(120,90,40,.5)' : 'rgba(255,240,200,.55)';
    const dashPeriod = 64;
    const off = scrollPx % dashPeriod;
    for (const lx of [LANES[0] + LANE_W / 2, LANES[1] + LANE_W / 2]) {
      for (let y = -dashPeriod + off; y < H; y += dashPeriod) {
        ctx.fillRect(lx - 3, y, 6, 34);
      }
    }
    // playfield edge lines
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(LANES[0] - LANE_W / 2 - 4, 0, 4, H);
    ctx.fillRect(LANES[2] + LANE_W / 2, 0, 4, H);

    if (zone === 0) barnyardSides(ctx, scrollPx);
    else if (zone === 1) kitchenSides(ctx, scrollPx, t);
    else forestSides(ctx, scrollPx, t);

    // dawn glow at the top for zone 0
    if (zone === 0) {
      const g = ctx.createLinearGradient(0, 0, 0, 150);
      g.addColorStop(0, 'rgba(255,150,60,.35)');
      g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, 150);
    }
  }

  function barnyardSides(ctx, scrollPx) {
    const spacing = 150;
    const off = scrollPx % spacing;
    for (let i = -1; i < 6; i++) {
      const y = i * spacing + off;
      for (const x of [LANES[0] - LANE_W / 2 - 60, LANES[2] + LANE_W / 2 + 60]) {
        // fence post
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(x - 6, y, 12, 54);
        ctx.fillStyle = '#7d5230';
        ctx.fillRect(x - 6, y, 12, 8);
        // hay bale on alternating posts
        if (((i % 2) + 2) % 2 === 0) {
          ellipse(ctx, x + (x < W / 2 ? -46 : 46), y + 30, 30, 20, '#d9a441');
          ellipse(ctx, x + (x < W / 2 ? -46 : 46), y + 24, 22, 13, '#e8b954');
        }
      }
    }
    // grass tufts
    ctx.strokeStyle = 'rgba(40,70,20,.6)';
    ctx.lineWidth = 2;
    const goff = (scrollPx * 1.0) % 90;
    for (let i = -1; i < 9; i++) {
      const y = i * 90 + goff;
      for (const x of [70, 150, 810, 890]) {
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 12);
        ctx.moveTo(x + 6, y); ctx.lineTo(x + 8, y - 14);
        ctx.moveTo(x + 12, y); ctx.lineTo(x + 18, y - 10);
        ctx.stroke();
      }
    }
  }

  function kitchenSides(ctx, scrollPx, t) {
    // floor tiles on the sides
    ctx.strokeStyle = 'rgba(140,110,60,.45)';
    ctx.lineWidth = 2;
    const tile = 72;
    const off = scrollPx % tile;
    for (let y = -tile + off; y < H; y += tile) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(LANES[0] - LANE_W / 2, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(LANES[2] + LANE_W / 2, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (const x of [60, 132, 828, 900]) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    // counters with pots
    const spacing = 190;
    const coff = scrollPx % spacing;
    for (let i = -1; i < 5; i++) {
      const y = i * spacing + coff;
      for (const x of [LANES[0] - LANE_W / 2 - 105, LANES[2] + LANE_W / 2 + 105]) {
        ctx.fillStyle = '#5d4a36';
        roundRectPath(ctx, x - 52, y, 104, 78, 8); ctx.fill();
        ctx.fillStyle = '#77603f';
        roundRectPath(ctx, x - 52, y, 104, 16, 8); ctx.fill();
        ellipse(ctx, x - 20, y + 46, 16, 11, '#9aa3ab');
        ellipse(ctx, x + 18, y + 40, 12, 9, '#b9c0c7');
      }
    }
    // warm lamp glow
    const g = ctx.createRadialGradient(W / 2, 60, 40, W / 2, 60, 420);
    g.addColorStop(0, 'rgba(255,210,120,.20)');
    g.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function forestSides(ctx, scrollPx, t) {
    const spacing = 165;
    const off = scrollPx % spacing;
    for (let i = -1; i < 6; i++) {
      const y = i * spacing + off;
      for (const x of [LANES[0] - LANE_W / 2 - 70, LANES[2] + LANE_W / 2 + 70]) {
        // tree: trunk + canopy circles
        ctx.fillStyle = '#4a3520';
        ctx.fillRect(x - 7, y + 26, 14, 30);
        ellipse(ctx, x, y + 8, 44, 34, '#2c4d26');
        ellipse(ctx, x - 24, y + 22, 28, 22, '#35602e');
        ellipse(ctx, x + 24, y + 22, 28, 22, '#35602e');
        ellipse(ctx, x, y + 2, 26, 20, '#3f7038');
      }
    }
    // fireflies drifting
    ctx.fillStyle = 'rgba(255,240,150,.85)';
    for (let i = 0; i < 14; i++) {
      const fx = (i * 137 + Math.sin(t * 0.7 + i * 2.1) * 26 + W) % W;
      const fy = (i * 89 + t * 12 + Math.cos(t * 0.9 + i) * 14) % H;
      const s = 2 + Math.sin(t * 3 + i * 1.7) * 1.1;
      if (s > 0.6) { ctx.beginPath(); ctx.arc(fx, fy, s, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  // ---------- turkey (top-down) ----------
  function turkey(ctx, x, y, opts) {
    const o = opts || {};
    const run = o.run || 0;
    const air = !!o.air;
    const slide = !!o.slide;
    const bob = air ? 0 : Math.sin(run * 14) * 2.5;
    const scale = air ? 1.18 : 1;
    // shadow
    ellipse(ctx, x, y + 26, air ? 20 : 28, air ? 7 : 10, 'rgba(0,0,0,.3)');
    if (o.blink) ctx.globalAlpha = 0.45;
    ctx.save();
    ctx.translate(x, y + bob - (air ? 10 : 0));
    ctx.scale(scale, scale * (slide ? 0.62 : 1));
    // tail fan (behind = below, since we run up) — long enough to
    // peek out from under the body in the top-down view
    const fanColors = ['#8a4b1d', '#a05a24', '#7a3f16', '#b06a2e', '#8a4b1d'];
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(0, 18);
      ctx.rotate(i * 0.42);
      ellipse(ctx, 0, 17, 9, 22, fanColors[i + 2]);
      ctx.restore();
    }
    // body
    ellipse(ctx, 0, 0, 27, 34, '#9c5a28');
    ellipse(ctx, 0, -4, 21, 27, '#b06a34');
    // wings flapping with the run cycle
    const flap = air ? 0.9 : Math.sin(run * 14) * 0.45;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 22, -2);
      ctx.rotate(s * (0.5 + flap * 0.5));
      ellipse(ctx, s * 8, 4, 8, 17, '#8a4b1d');
      ctx.restore();
    }
    // head (tucked when sliding)
    const hy = slide ? -22 : -32;
    ellipse(ctx, 0, hy, 11, 12, '#c07a3e');
    // beak pointing up
    ctx.fillStyle = '#f2a93b';
    ctx.beginPath();
    ctx.moveTo(-5, hy - 9); ctx.lineTo(5, hy - 9); ctx.lineTo(0, hy - 19);
    ctx.closePath(); ctx.fill();
    // wattle
    ellipse(ctx, 6, hy - 4, 4, 6, '#d63b2f');
    // eyes
    ellipse(ctx, -5, hy - 3, 2, 2.6, '#201408');
    ellipse(ctx, 5, hy - 3, 2, 2.6, '#201408');
    // feet (alternate while running, tucked in the air)
    if (!air && !slide) {
      const step = Math.sin(run * 14) > 0 ? 1 : -1;
      ctx.fillStyle = '#e08a2e';
      ctx.fillRect(-14, 28 + step * 3, 8, 5);
      ctx.fillRect(6, 28 - step * 3, 8, 5);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    if (o.shield) {
      ctx.strokeStyle = 'rgba(255,215,0,.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 2, 46, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // ---------- farmer (from behind, below the turkey) ----------
  function farmer(ctx, x, y, opts) {
    const o = opts || {};
    const run = o.run || 0;
    const legSwing = Math.sin(run * 11) * 8;
    ellipse(ctx, x, y + 44, 40, 11, 'rgba(0,0,0,.3)');
    // legs (boots below the shirt)
    ctx.fillStyle = '#3c4a6b';
    ctx.fillRect(x - 22, y + 26 + legSwing * 0.4, 15, 24);
    ctx.fillRect(x + 7, y + 26 - legSwing * 0.4, 15, 24);
    ctx.fillStyle = '#2b1c10';
    ctx.fillRect(x - 24, y + 48 + legSwing * 0.4, 19, 7);
    ctx.fillRect(x + 5, y + 48 - legSwing * 0.4, 19, 7);
    // plaid shirt (back)
    ctx.fillStyle = '#b03a2e';
    roundRectPath(ctx, x - 34, y - 12, 68, 44, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 14, y - 10); ctx.lineTo(x + i * 14, y + 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 32, y + 2 + i * 8); ctx.lineTo(x + 32, y + 2 + i * 8); ctx.stroke();
    }
    // arms pumping
    const armSwing = Math.sin(run * 11) * 6;
    ctx.fillStyle = '#b03a2e';
    roundRectPath(ctx, x - 46, y - 6 + armSwing * 0.5, 13, 30, 6); ctx.fill();
    roundRectPath(ctx, x + 33, y - 6 - armSwing * 0.5, 13, 30, 6); ctx.fill();
    ellipse(ctx, x - 40, y + 26 + armSwing * 0.5, 6, 6, '#e8b88a');
    ellipse(ctx, x + 40, y + 26 - armSwing * 0.5, 6, 6, '#e8b88a');
    // pitchfork in the right hand, prongs up
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 40, y + 26); ctx.lineTo(x + 48, y - 38); ctx.stroke();
    ctx.strokeStyle = '#9aa3ab';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x + 48 + i * 6, y - 38); ctx.lineTo(x + 48 + i * 6, y - 56); ctx.stroke();
    }
    // head + straw hat
    ellipse(ctx, x, y - 20, 15, 14, '#e8b88a');
    ellipse(ctx, x, y - 26, 30, 10, '#e3c15c');
    ellipse(ctx, x, y - 31, 16, 9, '#d9a441');
    ctx.fillStyle = '#b03a2e';
    ctx.fillRect(x - 16, y - 28, 32, 4);
    // state marks
    if (o.state === 'lunge-warn') {
      ctx.fillStyle = '#e74c3c';
      ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 58);
      ctx.textAlign = 'left';
    } else if (o.state === 'stunned') {
      ctx.fillStyle = '#ffd93b';
      ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      const wob = Math.sin((o.t || 0) * 6) * 4;
      ctx.fillText('★ ★ ★', x + wob, y - 56);
      ctx.textAlign = 'left';
      // corn bits stuck to the hat
      ellipse(ctx, x - 12, y - 34, 5, 7, '#f7dc6f');
      ellipse(ctx, x + 14, y - 30, 4, 6, '#f7dc6f');
    }
  }

  // ---------- hazards ----------
  function fence(ctx, x, y) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x - 66, y - 10, 132, 12);
    ctx.fillStyle = '#7d5230';
    ctx.fillRect(x - 66, y - 10, 132, 4);
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = '#5d3a1e';
      ctx.fillRect(x + i * 28 - 5, y - 16, 10, 24);
    }
  }

  function rollingPin(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#c98d4e';
    roundRectPath(ctx, -52, -11, 104, 22, 11); ctx.fill();
    ctx.fillStyle = '#a86f36';
    for (let i = -2; i <= 2; i++) {
      const ox = ((rot * 14 + i * 22) % 110 + 110) % 110 - 55;
      ctx.fillRect(ox, -11, 5, 22);
    }
    ctx.fillStyle = '#8a5a28';
    roundRectPath(ctx, -68, -5, 16, 10, 5); ctx.fill();
    roundRectPath(ctx, 52, -5, 16, 10, 5); ctx.fill();
    ctx.restore();
  }

  function hangingPot(ctx, x, y) {
    // chain from above, pot at head height, shadow on the ground
    ellipse(ctx, x, y + 18, 30, 8, 'rgba(0,0,0,.28)');
    ctx.strokeStyle = '#555c63';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(x, y - 64); ctx.lineTo(x, y - 16); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#6e767f';
    roundRectPath(ctx, x - 30, y - 16, 60, 34, 9); ctx.fill();
    ctx.fillStyle = '#8b939c';
    roundRectPath(ctx, x - 34, y - 20, 68, 9, 4); ctx.fill();
    ctx.fillStyle = '#4c5258';
    ctx.fillRect(x - 30, y + 8, 60, 5);
  }

  function ovenDoor(ctx, x, y) {
    // an oven door swung open across the lane at head height
    ellipse(ctx, x, y + 20, 44, 8, 'rgba(0,0,0,.28)');
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#3f464d';
    roundRectPath(ctx, -58, -18, 116, 30, 6); ctx.fill();
    ctx.fillStyle = '#596169';
    roundRectPath(ctx, -50, -12, 100, 18, 4); ctx.fill();
    ctx.fillStyle = '#2c3136';
    ctx.fillRect(-58, 8, 116, 5);
    ctx.restore();
  }

  function branch(ctx, x, y) {
    ellipse(ctx, x, y + 18, 48, 8, 'rgba(0,0,0,.3)');
    ctx.strokeStyle = '#4a3520';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x - 78, y - 6); ctx.lineTo(x + 78, y - 14); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 30, y - 9); ctx.lineTo(x - 48, y - 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 34, y - 12); ctx.lineTo(x + 52, y - 28); ctx.stroke();
    ellipse(ctx, x - 52, y - 24, 16, 10, '#35602e');
    ellipse(ctx, x + 56, y - 26, 15, 10, '#35602e');
    ellipse(ctx, x + 4, y - 20, 18, 11, '#3f7038');
  }

  function oven(ctx, x, y, mode, t) {
    // mode: 'idle' | 'glow' (telegraph) | 'flame' (burst)
    ctx.fillStyle = '#33383e';
    roundRectPath(ctx, x - 74, y - 30, 148, 60, 8); ctx.fill();
    ctx.fillStyle = '#454c54';
    roundRectPath(ctx, x - 74, y - 30, 148, 14, 8); ctx.fill();
    // door window
    const doorColor = mode === 'flame' ? '#ff7b2e' : mode === 'glow' ? '#c96a1e' : '#1c1f23';
    ctx.fillStyle = doorColor;
    roundRectPath(ctx, x - 52, y - 10, 104, 28, 5); ctx.fill();
    if (mode === 'glow') {
      const pulse = 0.25 + Math.sin(t * 10) * 0.15;
      ctx.fillStyle = 'rgba(255,140,40,' + pulse + ')';
      roundRectPath(ctx, x - 74, y - 30, 148, 60, 8); ctx.fill();
      ctx.fillStyle = '#ffd93b';
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 40);
      ctx.textAlign = 'left';
    }
    if (mode === 'flame') {
      for (let i = 0; i < 7; i++) {
        const fx = x - 60 + i * 20;
        const fh = 34 + Math.sin(t * 22 + i * 1.9) * 12;
        ctx.fillStyle = i % 2 ? '#ff9a3d' : '#ff6b1a';
        ctx.beginPath();
        ctx.moveTo(fx - 9, y - 8);
        ctx.lineTo(fx, y - 8 - fh);
        ctx.lineTo(fx + 9, y - 8);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd93b';
        ctx.beginPath();
        ctx.moveTo(fx - 4, y - 8);
        ctx.lineTo(fx, y - 8 - fh * 0.55);
        ctx.lineTo(fx + 4, y - 8);
        ctx.closePath(); ctx.fill();
      }
    }
    // knobs
    ellipse(ctx, x - 30, y - 23, 4, 4, '#9aa3ab');
    ellipse(ctx, x, y - 23, 4, 4, '#9aa3ab');
    ellipse(ctx, x + 30, y - 23, 4, 4, '#9aa3ab');
  }

  function puddle(ctx, x, y) {
    ellipse(ctx, x, y, 52, 15, 'rgba(70,130,200,.75)');
    ellipse(ctx, x - 14, y - 3, 22, 6, 'rgba(160,210,255,.6)');
  }

  // ---------- pickups ----------
  function corn(ctx, x, y, t) {
    const bob = Math.sin(t * 3 + x * 0.05) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    // husk leaves
    ctx.fillStyle = '#4e8c3a';
    ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(-14, 20); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 8); ctx.lineTo(14, 20); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
    // cob
    ctx.fillStyle = '#f7c948';
    roundRectPath(ctx, -8, -16, 16, 28, 8); ctx.fill();
    ctx.fillStyle = '#e8a91c';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      ctx.fillRect(-6 + c * 5, -12 + r * 6, 3, 3);
    }
    ctx.restore();
  }

  function goldenFeather(ctx, x, y, t) {
    const bob = Math.sin(t * 2.4 + x * 0.04) * 4;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(0.5 + Math.sin(t * 1.8) * 0.12);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, 'rgba(255,215,0,.5)');
    glow.addColorStop(1, 'rgba(255,215,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ellipse(ctx, 0, 0, 9, 20, '#ffd700');
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 22); ctx.stroke();
    ctx.restore();
  }

  function cranberryJar(ctx, x, y, t) {
    const bob = Math.sin(t * 2.8 + x * 0.06) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = 'rgba(190,225,245,.85)';
    roundRectPath(ctx, -14, -14, 28, 30, 6); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ellipse(ctx, -6, 4, 6, 6, '#c0392b');
    ellipse(ctx, 5, 8, 6, 6, '#a93226');
    ellipse(ctx, 0, -3, 6, 6, '#d64541');
    ellipse(ctx, 7, -6, 5, 5, '#c0392b');
    ctx.fillStyle = '#7d3c1a';
    ctx.fillRect(-15, -19, 30, 6);
    ctx.restore();
  }

  // ---------- projectiles ----------
  function knife(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // blade pointing up (direction of travel)
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.moveTo(-4, 6); ctx.lineTo(4, 6); ctx.lineTo(2, -16); ctx.lineTo(0, -22); ctx.lineTo(-2, -16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(-3, 6, 6, 12);
    ctx.restore();
  }

  function thrownCorn(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = '#f7c948';
    roundRectPath(ctx, -6, -11, 12, 20, 6); ctx.fill();
    ctx.fillStyle = '#e8a91c';
    ctx.fillRect(-4, -6, 3, 3); ctx.fillRect(1, -1, 3, 3); ctx.fillRect(-4, 4, 3, 3);
    ctx.restore();
  }

  // ---------- finish gate ----------
  function finishGate(ctx, y) {
    const x0 = LANES[0] - LANE_W / 2 - 24;
    const x1 = LANES[2] + LANE_W / 2 + 24;
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(x0 - 8, y - 6, 16, 90);
    ctx.fillRect(x1 - 8, y - 6, 16, 90);
    // banner
    ctx.fillStyle = '#2e7d4f';
    roundRectPath(ctx, x0, y - 34, x1 - x0, 34, 8); ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ FREEDOM FIELD ★', W / 2, y - 10);
    ctx.textAlign = 'left';
    // checkered strip on the ground
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = i % 2 ? '#f5f5f5' : '#222';
      ctx.fillRect(x0 + i * ((x1 - x0) / 18), y + 2, (x1 - x0) / 18, 12);
    }
  }

  return {
    W, H, LANES, LANE_W, TURKEY_Y, PPM,
    background, turkey, farmer,
    fence, rollingPin, hangingPot, ovenDoor, branch, oven, puddle,
    corn, goldenFeather, cranberryJar,
    knife, thrownCorn, finishGate,
  };
})();
