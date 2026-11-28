// Gobble Gauntlet — every sound is synthesized with WebAudio.
// No audio files, no network: oscillators and filtered noise only.
// M toggles mute. The music is a brisk plucked loop over a
// I–vi–IV–V progression in G, written for this game.
'use strict';
const Sound = (() => {
  let ctx = null;
  let bus = null;
  let muted = false;
  let musicId = null;
  let stepCount = 0;

  function open() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      bus = ctx.createGain();
      bus.gain.value = 0.45;
      bus.connect(ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  }

  // One enveloped oscillator note. `glide` bends the pitch to that Hz.
  function note(freq, seconds, wave, level, glide, delay) {
    if (!open() || muted) return;
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = wave || 'square';
    osc.frequency.setValueAtTime(freq, start);
    if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(24, glide), start + seconds);
    amp.gain.setValueAtTime(level || 0.18, start);
    amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(amp);
    amp.connect(bus);
    osc.start(start);
    osc.stop(start + seconds + 0.03);
  }

  // One burst of band-passed noise (whooshes, thuds, flames).
  function hiss(seconds, level, centerHz, delay) {
    if (!open() || muted) return;
    const start = ctx.currentTime + (delay || 0);
    const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerHz || 1000;
    filter.Q.value = 0.9;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(level || 0.14, start);
    amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(bus);
    src.start(start);
  }

  function arpeggio(freqs, gap, wave, level) {
    freqs.forEach((f, i) => note(f, 0.22, wave || 'triangle', level || 0.2, null, i * gap));
  }

  const api = {
    unlock() { if (open() && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },

    gobble() { // two quick descending gobbles
      note(460, 0.08, 'sawtooth', 0.15, 190);
      note(540, 0.07, 'sawtooth', 0.12, 230, 0.07);
      note(430, 0.09, 'sawtooth', 0.13, 170, 0.15);
    },
    hop() { note(340, 0.15, 'square', 0.13, 700); },
    slide() { note(520, 0.12, 'square', 0.1, 210); hiss(0.1, 0.06, 900); },
    lane() { hiss(0.07, 0.05, 1600); },
    corn() { note(920, 0.07, 'triangle', 0.19); note(1380, 0.1, 'triangle', 0.16, null, 0.05); },
    feather() { arpeggio([700, 1050, 1400], 0.08, 'sine', 0.2); },
    cranberry() { note(415, 0.12, 'triangle', 0.19, 554); note(831, 0.16, 'triangle', 0.15, null, 0.09); },
    toss() { hiss(0.09, 0.1, 2000); note(600, 0.08, 'square', 0.1, 900, 0.02); },
    stun() { note(300, 0.3, 'sine', 0.2, 120); note(340, 0.25, 'sine', 0.14, 140, 0.12); },
    hit() { hiss(0.16, 0.28, 650); note(190, 0.24, 'sawtooth', 0.19, 55); },
    shieldBreak() { hiss(0.11, 0.2, 2600); note(1250, 0.14, 'square', 0.13, 280); },
    knife() { hiss(0.15, 0.11, 3400); },
    flame() { hiss(0.28, 0.09, 420); },
    lungeWarn() { note(880, 0.09, 'square', 0.16); note(880, 0.09, 'square', 0.16, null, 0.14); },
    lunge() { note(150, 0.2, 'sawtooth', 0.17, 330); },
    splash() { hiss(0.14, 0.12, 800); },
    thud() { note(95, 0.11, 'sine', 0.28, 48); },
    caught() { arpeggio([415, 349, 277, 208], 0.21, 'triangle', 0.21); },
    escaped() { arpeggio([554, 698, 831, 1109, 831, 1109], 0.12, 'triangle', 0.19); },
    click() { note(720, 0.05, 'square', 0.09); },

    startMusic() {
      if (!open() || musicId) return;
      const roots = [196, 165, 175, 147];        // G3 E3 F3 D3
      const pattern = [1, 1.5, 2, 1.5, 1.25, 1.5, 2, 2.5];
      musicId = setInterval(() => {
        if (muted) return;
        const bar = Math.floor(stepCount / pattern.length) % roots.length;
        const f = roots[bar] * pattern[stepCount % pattern.length] * 2;
        note(f, 0.1, 'triangle', 0.065);
        if (stepCount % pattern.length === 0) note(roots[bar], 0.38, 'sine', 0.09);
        stepCount++;
      }, 138);
    },
    stopMusic() {
      if (musicId) { clearInterval(musicId); musicId = null; }
    },
  };
  return api;
})();
