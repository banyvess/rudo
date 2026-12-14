/**
 * RUDO - sounds.js
 * Tiny synthesized sound effects using the Web Audio API.
 * No audio files needed. Respects the "Sound effects" setting.
 */

let enabled = true;
let ctx = null;

export function setSoundEnabled(value) {
  enabled = !!value;
}

function getAudio() {
  if (!enabled || typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(
  ac,
  { freq, to, type = 'sine', start = 0, dur = 0.15, vol = 0.18 }
) {
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  click() {
    const ac = getAudio();
    if (!ac) return;
    tone(ac, { freq: 620, to: 880, type: 'triangle', dur: 0.07, vol: 0.1 });
  },
  roll() {
    const ac = getAudio();
    if (!ac) return;
    for (let i = 0; i < 7; i++) {
      tone(ac, {
        freq: 160 + Math.random() * 260,
        type: 'square',
        start: i * 0.09,
        dur: 0.05,
        vol: 0.05,
      });
    }
  },
  step() {
    const ac = getAudio();
    if (!ac) return;
    tone(ac, { freq: 520, to: 720, type: 'sine', dur: 0.07, vol: 0.12 });
  },
  capture() {
    const ac = getAudio();
    if (!ac) return;
    tone(ac, { freq: 560, to: 90, type: 'sawtooth', dur: 0.35, vol: 0.14 });
    tone(ac, {
      freq: 300,
      to: 60,
      type: 'square',
      start: 0.05,
      dur: 0.3,
      vol: 0.07,
    });
  },
  home() {
    const ac = getAudio();
    if (!ac) return;
    [523, 659, 784].forEach((f, i) =>
      tone(ac, {
        freq: f,
        type: 'triangle',
        start: i * 0.09,
        dur: 0.18,
        vol: 0.15,
      })
    );
  },
  win() {
    const ac = getAudio();
    if (!ac) return;
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      tone(ac, {
        freq: f,
        type: 'triangle',
        start: i * 0.12,
        dur: 0.24,
        vol: 0.15,
      })
    );
  },
};

export function vibrate(pattern, allowed = true) {
  if (allowed && typeof navigator !== 'undefined' && navigator.vibrate)
    navigator.vibrate(pattern);
}
