// Gobble Gauntlet — deterministic course generation.
//
// Everything about the 900 m run is derived from one fixed seed with a
// small seeded PRNG (mulberry32), so the course is identical on every
// load and the screenshots are reproducible. This file is pure logic:
// no DOM, no canvas, no clock. The browser loads it as a classic
// script (globals below); the node logic test requires it through the
// module.exports guard at the bottom.
'use strict';

// mulberry32: a tiny 32-bit seeded generator. Same seed, same stream.
function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6D2B79F5) >>> 0;
    let z = state;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

function randBetween(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

function randInt(rng, lo, hi) { // inclusive both ends
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

// ---- course layout -------------------------------------------------
// The run is 900 m in three 300 m zones. Items sit in one of 3 lanes
// (0, 1, 2) at a distance in meters. Hazard kinds:
//   low  (hop over):  'fence', 'pin' (rolling pin)
//   tall (slide under): 'pot' (hanging pot), 'ovendoor', 'branch'
//   lane block:       'oven' (flame bursts on a timer; hop does not help)
//   slow:             'puddle'
// Pickups: 'corn', 'feather' (shield), 'cranberry' (farmer slow).
//
// Invariants the layout guarantees (checked by the node logic test):
//   - items are sorted by distance, all inside (20, 880)
//   - hazard rows are at least MIN_ROW_GAP meters apart
//   - a hazard row never blocks all three lanes (one lane stays free)
//   - an oven row holds the oven alone (two lanes stay free)
//   - corn clusters stay inside one lane

const COURSE_TOTAL = 900;
const MIN_ROW_GAP = 9;

function zoneIndex(dist) {
  if (dist < 300) return 0; // Dawn Barnyard
  if (dist < 600) return 1; // Kitchen Floor
  return 2;                 // Forest Path
}

const HAZARDS_BY_ZONE = [
  ['fence', 'pin', 'fence', 'puddle'],                 // barnyard
  ['oven', 'pot', 'ovendoor', 'pin', 'oven'],           // kitchen
  ['branch', 'fence', 'pin', 'puddle', 'branch'],       // forest
];

function buildCourse(seed) {
  const rng = seededRandom(seed);
  const items = [];
  let d = 32;
  let lastHazardRow = -100;

  while (d < COURSE_TOTAL - 24) {
    d += randBetween(rng, 8, 14);
    const zone = zoneIndex(d);
    const roll = rng();

    if (roll < 0.30) {
      // corn cluster: 3-5 cobs in a single lane (never past the finish approach)
      const lane = randInt(rng, 0, 2);
      const n = randInt(rng, 3, 5);
      if (d + (n - 1) * 1.5 > COURSE_TOTAL - 22) continue;
      for (let i = 0; i < n; i++) {
        items.push({ type: 'corn', dist: d + i * 1.5, lane, taken: false });
      }
      d += n * 1.5;
      continue;
    }

    if (roll < 0.38) {
      const kind = rng() < 0.5 ? 'feather' : 'cranberry';
      items.push({ type: kind, dist: d, lane: randInt(rng, 0, 2), taken: false });
      continue;
    }

    // hazard row — respect the minimum gap between rows
    if (d - lastHazardRow < MIN_ROW_GAP) continue;
    lastHazardRow = d;

    const kind = pickOne(rng, HAZARDS_BY_ZONE[zone]);
    if (kind === 'oven') {
      items.push({ type: 'oven', dist: d, lane: randInt(rng, 0, 2), phase: rng() * 3.2, flame: false, glow: false });
      continue;
    }
    // one or two lanes blocked, never all three
    const lanes = [0, 1, 2];
    const first = lanes.splice(randInt(rng, 0, 2), 1)[0];
    items.push({ type: kind, dist: d, lane: first, rot: rng() * 6 });
    if (rng() < 0.45) {
      const second = lanes[randInt(rng, 0, 1)];
      const kind2 = pickOne(rng, HAZARDS_BY_ZONE[zone].filter((k) => k !== 'oven'));
      items.push({ type: kind2, dist: d + randBetween(rng, -0.6, 0.6), lane: second, rot: rng() * 6 });
    }
  }

  items.sort((a, b) => a.dist - b.dist);
  return { items, total: COURSE_TOTAL };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { seededRandom, randBetween, randInt, pickOne, buildCourse, zoneIndex, COURSE_TOTAL, MIN_ROW_GAP };
}
