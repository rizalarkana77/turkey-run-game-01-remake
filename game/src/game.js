// GOBBLE GAUNTLET — Breakout Before Breakfast.
// A vertical three-lane escape: you are the turkey, sprinting up the
// screen toward Freedom Field, 900 m away. The farmer is right behind
// you with a pitchfork and a pocketful of carving knives. Weave lanes,
// hop the low hazards, slide under the tall ones, peck-toss corn
// backward to slow him down — and do not end up as breakfast.
'use strict';
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = Art.W, H = Art.H;
  const PPM = Art.PPM, TURKEY_Y = Art.TURKEY_Y;
  const TOTAL = COURSE_TOTAL;          // 900 m to Freedom Field
  const SEED = 20261128;
  const HOP_DUR = 0.45;
  const SLIDE_DUR = 0.5;
  const LANE_SPEED = 760;              // px/s lane-change slide

  const params = new URLSearchParams(location.search);
  const SHOT = params.get('shot');     // deterministic staged scene

  const ZONE_NAMES = ['DAWN BARNYARD', 'KITCHEN FLOOR', 'FOREST PATH'];

  let state = 'title'; // title | play | pause | caught | escaped
  let G = null;
  let lastTs = 0;
  let buttons = [];

  function newGame() {
    const course = buildCourse(SEED);
    const rng = seededRandom(SEED ^ 0x5eed);
    return {
      t: 0, dist: 0, speed: 6.5, score: 0, corn: 0, nearMiss: 0,
      feathers: 3, shield: false, invuln: 0,
      ammo: 1, cornBank: 0,
      turkey: { lane: 1, x: Art.LANES[1], hopT: 0, slideT: 0, slowT: 0 },
      farmer: {
        gap: 26, x: Art.LANES[1], state: 'chase',
        timer: randBetween(rng, 9, 15), slowT: 0, knifeT: randBetween(rng, 4, 7),
      },
      knives: [], tosses: [], items: course.items, rng,
      zoneShown: -1, zoneBannerT: 0,
      best: +(localStorage.getItem('gg-best') || 0),
    };
  }

  function startRun() {
    G = newGame();
    state = 'play';
    Sound.unlock();
    Sound.startMusic();
    Sound.gobble();
  }

  function endRun(kind) {
    state = kind;
    Sound.stopMusic();
    if (kind === 'escaped') {
      G.score += G.feathers * 150 + 500;
      Sound.escaped();
    } else {
      Sound.caught();
    }
    if (G.score > G.best) {
      G.best = G.score;
      try { localStorage.setItem('gg-best', String(G.best)); } catch (e) { /* private mode */ }
    }
  }

  function loseFeather() {
    if (G.invuln > 0 || state !== 'play') return;
    if (G.shield) {
      G.shield = false;
      G.invuln = 1.5;
      Sound.shieldBreak();
      G.farmer.gap = Math.max(4, G.farmer.gap - 3);
      return;
    }
    G.feathers--;
    G.invuln = 1.5;
    G.farmer.gap = Math.max(2, G.farmer.gap - 5);
    Sound.hit();
    if (G.feathers <= 0) endRun('caught');
  }

  // ---------- input ----------
  function moveLane(dir) {
    if (!G || state !== 'play') return;
    const next = Math.max(0, Math.min(2, G.turkey.lane + dir));
    if (next !== G.turkey.lane) { G.turkey.lane = next; Sound.lane(); }
  }
  function hop() {
    if (!G || state !== 'play') return;
    if (G.turkey.hopT <= 0) { G.turkey.hopT = HOP_DUR; G.turkey.slideT = 0; Sound.hop(); }
  }
  function slide() {
    if (!G || state !== 'play') return;
    if (G.turkey.slideT <= 0) { G.turkey.slideT = SLIDE_DUR; G.turkey.hopT = 0; Sound.slide(); }
  }
  function peckToss() {
    if (!G || state !== 'play' || G.ammo <= 0) return;
    G.ammo--;
    G.tosses.push({
      x: G.turkey.x, y: TURKEY_Y + 16, vy: 540, rot: 0,
      targetY: TURKEY_Y + G.farmer.gap * PPM,
    });
    Sound.toss();
  }

  addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    Sound.unlock();
    if (e.code === 'KeyM') { Sound.toggleMute(); return; }
    if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) { startRun(); return; }
    if ((state === 'caught' || state === 'escaped') && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR')) { startRun(); return; }
    if (state === 'play' && e.code === 'KeyP') { state = 'pause'; Sound.stopMusic(); return; }
    if (state === 'pause' && (e.code === 'KeyP' || e.code === 'Enter')) { state = 'play'; Sound.startMusic(); return; }
    if (state !== 'play') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveLane(-1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') moveLane(1);
    else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') hop();
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') slide();
    else if (e.code === 'KeyF') peckToss();
  });

  canvas.addEventListener('pointerdown', (e) => {
    Sound.unlock();
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (W / r.width);
    const y = (e.clientY - r.top) * (H / r.height);
    for (const b of buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { Sound.click(); b.fn(); return; }
    }
    if (state !== 'play' || !G) return;
    const dx = x - G.turkey.x, dy = y - TURKEY_Y;
    if (dx * dx + dy * dy < 55 * 55) { peckToss(); return; }
    // click a lane to move there
    let bestLane = 0, bestD = 1e9;
    Art.LANES.forEach((lx, i) => { const d = Math.abs(x - lx); if (d < bestD) { bestD = d; bestLane = i; } });
    if (bestLane !== G.turkey.lane) { G.turkey.lane = bestLane; Sound.lane(); }
  });

  // ---------- update ----------
  function ovenMode(it) {
    const cyc = (G.t + it.phase) % 3.2;
    if (cyc < 1.1) return 'flame';
    if (cyc > 2.5) return 'glow';
    return 'idle';
  }

  function update(dt) {
    if (state !== 'play' || !G) return;
    const T = G.turkey, F = G.farmer;
    G.t += dt;
    if (G.invuln > 0) G.invuln -= dt;
    if (T.hopT > 0) T.hopT -= dt;
    if (T.slideT > 0) T.slideT -= dt;
    if (T.slowT > 0) T.slowT -= dt;
    if (F.slowT > 0) F.slowT -= dt;

    // turkey pace: gentle ramp, puddle drag
    let targetSpeed = 6.5 + (G.dist / TOTAL) * 2.0;
    if (T.slowT > 0) targetSpeed *= 0.55;
    G.speed += (targetSpeed - G.speed) * Math.min(1, dt * 3);
    G.dist += G.speed * dt;
    G.score = Math.floor(G.dist) + G.corn * 10 + G.nearMiss * 5;

    // lane slide
    const laneX = Art.LANES[T.lane];
    const dx = laneX - T.x;
    const step = LANE_SPEED * dt;
    T.x += Math.abs(dx) < step ? dx : Math.sign(dx) * step;

    // zone banner
    const zone = zoneIndex(G.dist);
    if (zone !== G.zoneShown) { G.zoneShown = zone; G.zoneBannerT = 2.4; }
    if (G.zoneBannerT > 0) G.zoneBannerT -= dt;

    // farmer AI
    const ramp = 6.2 + (G.dist / TOTAL) * 2.4;
    let fSpeed = ramp;
    if (F.state === 'stunned') {
      fSpeed = 0;
      F.timer -= dt;
      if (F.timer <= 0) { F.state = 'chase'; F.timer = randBetween(G.rng, 9, 15); }
    } else if (F.state === 'lunge-warn') {
      fSpeed = ramp * 0.7;
      F.timer -= dt;
      if (F.timer <= 0) { F.state = 'lunge'; F.timer = 1.1; Sound.lunge(); }
    } else if (F.state === 'lunge') {
      fSpeed = 12.5;
      F.timer -= dt;
      if (F.timer <= 0) { F.state = 'chase'; F.timer = randBetween(G.rng, 10, 16); }
    } else {
      F.timer -= dt;
      if (F.timer <= 0) { F.state = 'lunge-warn'; F.timer = 0.8; Sound.lungeWarn(); }
    }
    if (F.slowT > 0) fSpeed *= 0.55;
    F.gap += (G.speed - fSpeed) * dt;
    F.gap = Math.min(F.gap, 60);
    // farmer drifts toward the turkey's lane
    const fdx = T.x - F.x;
    const fstep = 300 * dt;
    F.x += Math.abs(fdx) < fstep ? fdx : Math.sign(fdx) * fstep;
    if (F.gap <= 0) { F.gap = 0; endRun('caught'); return; }

    // knives thrown up the turkey's lane
    if ((F.state === 'chase' || F.state === 'lunge') && F.gap < 32) {
      F.knifeT -= dt;
      if (F.knifeT <= 0) {
        F.knifeT = randBetween(G.rng, 4, 7);
        G.knives.push({
          lane: T.lane, x: Art.LANES[T.lane],
          y: TURKEY_Y + F.gap * PPM, vy: G.speed * PPM - 540, rot: 0,
        });
        Sound.knife();
      }
    }
    for (const k of G.knives) {
      k.y += k.vy * dt;
      k.rot += dt * 7;
      if (!k.passed && k.y <= TURKEY_Y + 6) {
        k.passed = true;
        if (k.lane === T.lane && T.hopT <= 0) { k.dead = true; loseFeather(); }
        else G.nearMiss++;
      }
      if (k.y < -50) k.dead = true;
    }
    G.knives = G.knives.filter((k) => !k.dead);

    // peck-tossed corn flying backward
    for (const c of G.tosses) {
      c.y += c.vy * dt;
      c.rot += dt * 9;
      if (c.y >= c.targetY) {
        c.dead = true;
        if (F.gap <= 16 && F.state !== 'stunned') {
          F.state = 'stunned';
          F.timer = 2.0;
          Sound.stun();
        }
      }
      if (c.y > H + 60) c.dead = true;
    }
    G.tosses = G.tosses.filter((c) => !c.dead);

    // course items
    const myLane = T.lane;
    for (const it of G.items) {
      const rel = it.dist - G.dist;
      if (rel < -6 || rel > 30) continue;
      if (it.type === 'oven') {
        it.mode = ovenMode(it);
        if (it.mode === 'flame' && rel > 0 && rel < 14 && !it.sounded) { it.sounded = true; Sound.flame(); }
        if (it.mode !== 'flame') it.sounded = false;
      }
      if (it.counted) continue;
      if (it.type === 'corn') {
        if (!it.taken && Math.abs(rel) < 0.9 && it.lane === myLane) {
          it.taken = true;
          G.corn++;
          G.cornBank++;
          if (G.cornBank >= 5) { G.cornBank = 0; G.ammo = Math.min(3, G.ammo + 1); }
          Sound.corn();
        }
        continue;
      }
      if (it.type === 'feather' || it.type === 'cranberry') {
        if (!it.taken && Math.abs(rel) < 1.1 && it.lane === myLane) {
          it.taken = true;
          if (it.type === 'feather') { G.shield = true; Sound.feather(); }
          else { F.slowT = 4; Sound.cranberry(); }
        }
        continue;
      }
      // hazards: judge the crossing once, when the row reaches the turkey
      if (rel <= 0.4 && rel > -1.2) {
        it.counted = true;
        if (it.lane !== myLane) {
          if (Math.abs(it.lane - myLane) === 1) G.nearMiss++;
          continue;
        }
        if (it.type === 'fence' || it.type === 'pin') {
          if (T.hopT <= 0) loseFeather();
        } else if (it.type === 'pot' || it.type === 'ovendoor' || it.type === 'branch') {
          if (T.slideT <= 0) loseFeather();
        } else if (it.type === 'oven') {
          if (it.mode === 'flame') loseFeather();
        } else if (it.type === 'puddle') {
          if (T.hopT <= 0) { T.slowT = 1.0; Sound.splash(); }
        }
      }
    }

    if (G.dist >= TOTAL) { G.dist = TOTAL; endRun('escaped'); }
  }

  // ---------- drawing ----------
  function screenY(dist) { return TURKEY_Y - (dist - G.dist) * PPM; }

  function drawWorld() {
    const zone = zoneIndex(G.dist);
    Art.background(ctx, zone, G.dist * PPM, G.t);
    // finish gate
    const gateY = screenY(TOTAL);
    if (gateY > -120 && gateY < H + 60) Art.finishGate(ctx, gateY);
    // items
    for (const it of G.items) {
      const y = screenY(it.dist);
      if (y < -110 || y > H + 110) continue;
      const x = Art.LANES[it.lane];
      if (it.type === 'fence') Art.fence(ctx, x, y);
      else if (it.type === 'pin') Art.rollingPin(ctx, x, y, it.rot + G.t * 2.5);
      else if (it.type === 'pot') Art.hangingPot(ctx, x, y);
      else if (it.type === 'ovendoor') Art.ovenDoor(ctx, x, y);
      else if (it.type === 'branch') Art.branch(ctx, x, y);
      else if (it.type === 'oven') Art.oven(ctx, x, y, it.mode || ovenMode(it), G.t);
      else if (it.type === 'puddle') Art.puddle(ctx, x, y);
      else if (it.type === 'corn' && !it.taken) Art.corn(ctx, x, y, G.t);
      else if (it.type === 'feather' && !it.taken) Art.goldenFeather(ctx, x, y, G.t);
      else if (it.type === 'cranberry' && !it.taken) Art.cranberryJar(ctx, x, y, G.t);
    }
    // tossed corn
    for (const c of G.tosses) Art.thrownCorn(ctx, c.x, c.y, c.rot);
    // farmer (below the turkey; off-screen when the gap is wide)
    const fy = TURKEY_Y + G.farmer.gap * PPM - 6;
    if (fy < H + 90) {
      Art.farmer(ctx, G.farmer.x, fy, {
        run: G.t * (G.farmer.state === 'lunge' ? 1.6 : 1),
        state: G.farmer.state, t: G.t,
      });
    }
    // knives
    for (const k of G.knives) Art.knife(ctx, k.x, k.y, k.rot);
    // turkey
    const T = G.turkey;
    Art.turkey(ctx, T.x, TURKEY_Y, {
      run: G.t, air: T.hopT > 0, slide: T.slideT > 0,
      blink: G.invuln > 0 && Math.floor(G.t * 10) % 2 === 0,
      shield: G.shield,
    });
  }

  function panel(x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(24,12,4,' + (alpha == null ? 0.72 : alpha) + ')';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,201,102,.55)'; ctx.lineWidth = 2; ctx.stroke();
  }
  function text(str, x, y, size, color, align, bold) {
    ctx.fillStyle = color || '#fff';
    ctx.font = (bold === false ? '' : 'bold ') + size + 'px "Trebuchet MS", sans-serif';
    ctx.textAlign = align || 'left';
    ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  }
  function button(x, y, w, h, label, fn) {
    ctx.fillStyle = '#e67e22';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
    ctx.fillStyle = '#c25e10';
    ctx.beginPath(); ctx.roundRect(x, y + h - 6, w, 6, 3); ctx.fill();
    text(label, x + w / 2, y + h / 2 + 7, 20, '#fff7e6', 'center');
    buttons.push({ x, y, w, h, fn });
  }

  function drawHUD() {
    panel(14, 12, 420, 96, 0.55);
    text('SCORE ' + G.score, 28, 42, 22, '#ffd93b');
    text('DIST ' + Math.floor(G.dist) + ' / ' + TOTAL + ' m', 28, 68, 16, '#fff');
    // feathers (lives)
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(268 + i * 32, 44); ctx.rotate(0.5);
      ctx.fillStyle = i < G.feathers ? '#ffd700' : 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 15, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
    text('CORN x' + G.corn, 28, 94, 15, '#f7dc6f');
    // peck-toss ammo
    text('TOSS', 140, 94, 13, 'rgba(255,255,255,.75)');
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < G.ammo ? '#f7c948' : 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.roundRect(186 + i * 18, 82, 11, 15, 5); ctx.fill();
    }
    if (G.shield) text('SHIELD', 252, 94, 13, '#ffe97a');
    // farmer proximity
    panel(560, 12, 386, 66, 0.55);
    text('FARMER', 574, 38, 15, '#ffb3a0');
    const frac = Math.max(0, Math.min(1, G.farmer.gap / 40));
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(574, 46, 358, 14);
    ctx.fillStyle = frac < 0.2 ? '#e74c3c' : frac < 0.45 ? '#f39c12' : '#2ecc71';
    ctx.fillRect(574, 46, 358 * frac, 14);
    const fstate = G.farmer.state === 'stunned' ? 'STUNNED — corn in his face!' :
      G.farmer.state === 'lunge-warn' ? 'HE IS ABOUT TO LUNGE!' :
      G.farmer.state === 'lunge' ? 'LUNGING!' :
      G.farmer.slowT > 0 ? 'slowed by cranberry' : Math.floor(G.farmer.gap) + ' m behind';
    text(fstate, 932, 38, 14, '#fff', 'right');
    // progress bar
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, H - 10, W, 10);
    ctx.fillStyle = '#ffd93b'; ctx.fillRect(0, H - 10, W * (G.dist / TOTAL), 10);
    text('FREEDOM FIELD ↑', W - 12, H - 16, 13, '#d8f3c8', 'right');
    if (G.zoneBannerT > 0) {
      ctx.globalAlpha = Math.min(1, G.zoneBannerT);
      text(ZONE_NAMES[zoneIndex(G.dist)], W / 2, 160, 42, '#fff7e6', 'center');
      ctx.globalAlpha = 1;
    }
    if (Sound.isMuted()) text('MUTED (M)', W - 12, 96, 13, 'rgba(255,255,255,.6)', 'right');
  }

  function drawTitle() {
    G = G || newGame();
    G.t = 8; G.dist = 55; G.zoneShown = 0; G.zoneBannerT = 0;
    drawWorld();
    ctx.fillStyle = 'rgba(20,8,2,.45)'; ctx.fillRect(0, 0, W, H);
    panel(150, 96, 660, 420, 0.84);
    text('GOBBLE GAUNTLET', W / 2, 172, 50, '#ffd93b', 'center');
    text('Breakout Before Breakfast', W / 2, 206, 22, '#ffe9a8', 'center', false);
    text('You are the turkey. The farmer wants you for breakfast.', W / 2, 248, 17, '#fff', 'center', false);
    text('Sprint 900 m up to the Freedom Field gate!', W / 2, 272, 17, '#fff', 'center', false);
    text('← → / A D change lane · SPACE hop · ↓ slide · click a lane', W / 2, 312, 16, '#cdeffd', 'center');
    text('Hop fences & rolling pins · slide under pots, doors & branches', W / 2, 336, 16, '#cdeffd', 'center');
    text('Click the turkey (or F) to peck-toss corn at the farmer', W / 2, 360, 16, '#cdeffd', 'center');
    text('Golden feather = shield · Cranberry jar = slows the farmer', W / 2, 384, 16, '#cdeffd', 'center');
    text('P pause · M mute · R restart after the run', W / 2, 408, 14, 'rgba(255,255,255,.65)', 'center', false);
    button(W / 2 - 130, 426, 260, 46, '▶  RUN FOR IT!', startRun);
    if (G.best > 0) text('Best score: ' + G.best, W / 2, 500, 15, '#ffd93b', 'center');
  }

  function drawEnd(kind) {
    drawWorld();
    ctx.fillStyle = kind === 'escaped' ? 'rgba(10,40,10,.45)' : 'rgba(40,5,2,.55)';
    ctx.fillRect(0, 0, W, H);
    panel(180, 150, 600, 340, 0.88);
    if (kind === 'escaped') {
      text('🦃  FREEDOM FIELD!', W / 2, 224, 42, '#7CFC98', 'center');
      text('You made it. Breakfast is cancelled — gloriously.', W / 2, 258, 16, '#fff', 'center', false);
    } else {
      text('🍳  DINNER IS SERVED', W / 2, 224, 42, '#ff8a75', 'center');
      text('The farmer got his breakfast. The skillet weeps with joy.', W / 2, 258, 16, '#fff', 'center', false);
    }
    text('Distance: ' + Math.floor(G.dist) + ' m', W / 2, 302, 20, '#fff', 'center');
    text('Corn: ' + G.corn + '   Near misses: ' + G.nearMiss + '   Feathers left: ' + G.feathers, W / 2, 330, 17, '#ffe9a8', 'center');
    text('SCORE: ' + G.score, W / 2, 368, 30, '#ffd93b', 'center');
    text('Best: ' + G.best, W / 2, 396, 15, 'rgba(255,255,255,.7)', 'center', false);
    button(W / 2 - 130, 412, 260, 46, '↻  RUN AGAIN', startRun);
  }

  function drawPause() {
    drawWorld(); drawHUD();
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, W, H);
    text('PAUSED', W / 2, 330, 48, '#fff', 'center');
    text('P or Enter to resume', W / 2, 366, 18, '#cdeffd', 'center', false);
  }

  function render() {
    buttons = [];
    if (state === 'title') drawTitle();
    else if (state === 'play') { drawWorld(); drawHUD(); }
    else if (state === 'pause') drawPause();
    else drawEnd(state);
  }

  // ---------- screenshot staging ----------
  function stageShot(name) {
    G = newGame();
    if (name === 'title') { state = 'title'; G.best = 0; render(); return; }
    state = 'play';
    if (name === 'barnyard') {
      const fence = G.items.find((it) => (it.type === 'fence' || it.type === 'pin') && it.dist > 90);
      G.dist = fence ? fence.dist - 6 : 120;
      G.t = 11.4; G.corn = 6; G.ammo = 2; G.feathers = 3;
      G.score = Math.floor(G.dist) + 60;
      G.farmer.gap = 6.5; G.farmer.state = 'chase';
      G.turkey.lane = fence ? fence.lane : 1;
      G.turkey.x = Art.LANES[G.turkey.lane];
      G.turkey.hopT = 0.25; // mid-hop toward the fence row ahead
      G.farmer.x = G.turkey.x - 24;
    } else if (name === 'kitchen') {
      const oven = G.items.find((it) => it.type === 'oven' && it.dist > 300);
      G.dist = oven ? oven.dist - 11 : 420;
      // pick a t where this oven is mid-flame
      G.t = oven ? (Math.ceil(40 / 3.2) * 3.2 - oven.phase + 0.4) : 40;
      G.corn = 17; G.ammo = 3; G.feathers = 2; G.shield = true;
      G.score = Math.floor(G.dist) + 170 + 25;
      G.farmer.gap = 5.5; G.farmer.state = 'lunge-warn';
      G.turkey.lane = 0; G.turkey.x = Art.LANES[0];
      G.farmer.x = Art.LANES[0] + 20;
      G.knives.push({ lane: 0, x: Art.LANES[0], y: TURKEY_Y - 130, vy: 0, rot: 2.4 });
      G.tosses.push({ x: Art.LANES[0] + 8, y: TURKEY_Y + 90, vy: 0, rot: 1.2, targetY: 1e9 });
      for (const it of G.items) if (it.type === 'oven') it.mode = ovenMode(it);
    } else if (name === 'escaped') {
      G.dist = TOTAL; G.t = 130; G.corn = 38; G.nearMiss = 7; G.feathers = 2;
      G.score = TOTAL + 380 + 35 + 300 + 500; G.best = G.score;
      G.farmer.gap = 22; G.farmer.x = Art.LANES[1];
      state = 'escaped';
    } else if (name === 'caught') {
      G.dist = 640; G.t = 88; G.corn = 15; G.nearMiss = 3; G.feathers = 0;
      G.score = 640 + 150 + 15; G.best = 1515;
      G.farmer.gap = 2; G.farmer.x = Art.LANES[1];
      state = 'caught';
    }
    G.zoneShown = zoneIndex(G.dist);
    G.zoneBannerT = 0;
    render();
  }

  function frame(ts) {
    const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  if (SHOT) stageShot(SHOT);
  else { G = newGame(); requestAnimationFrame(frame); }
})();
