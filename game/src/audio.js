// audio.js — every sound in the vault is synthesised live with WebAudio:
// clicks, keypad beeps, a dial ratchet, lock clunks and the escape chime.
// No audio files, no network: the room hums entirely on its own.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone({ freq = 440, end = null, type = "sine", seconds = 0.12, gain = 0.16, delay = 0 }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), start + seconds);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.03);
}

function noiseBurst({ seconds = 0.09, gain = 0.12, delay = 0, lowpass = 900 }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
}

export function setMuted(value) {
  muted = Boolean(value);
  return muted;
}

export function isMuted() {
  return muted;
}

/** A soft wooden tick for examining ordinary objects. */
export function playExamine() {
  tone({ freq: 620, end: 420, type: "triangle", seconds: 0.09, gain: 0.1 });
}

/** A bright pickup sparkle when an item joins the inventory. */
export function playPickup() {
  tone({ freq: 880, type: "sine", seconds: 0.12, gain: 0.14 });
  tone({ freq: 1318, type: "sine", seconds: 0.18, gain: 0.12, delay: 0.08 });
}

/** One keypad digit, pitched by the digit so codes have a melody. */
export function playKeypadDigit(digit) {
  tone({ freq: 520 + Number(digit) * 55, type: "square", seconds: 0.09, gain: 0.055 });
}

/** The ratchet click of the safe dial settling on a number. */
export function playDialClick() {
  noiseBurst({ seconds: 0.05, gain: 0.16, lowpass: 2400 });
  tone({ freq: 190, end: 120, type: "triangle", seconds: 0.07, gain: 0.1 });
}

/** A heavy, satisfying clunk when a lock gives up. */
export function playUnlock() {
  noiseBurst({ seconds: 0.14, gain: 0.2, lowpass: 700 });
  tone({ freq: 140, end: 70, type: "sine", seconds: 0.28, gain: 0.24 });
  tone({ freq: 1046, type: "sine", seconds: 0.22, gain: 0.1, delay: 0.12 });
  tone({ freq: 1568, type: "sine", seconds: 0.3, gain: 0.09, delay: 0.22 });
}

/** A low buzz for a wrong code — the room disapproves. */
export function playWrong() {
  tone({ freq: 164, type: "sawtooth", seconds: 0.24, gain: 0.07 });
  tone({ freq: 155, type: "sawtooth", seconds: 0.24, gain: 0.07, delay: 0.02 });
}

/** A slow hinge creak as the vault door swings into the moonlight. */
export function playDoorCreak() {
  tone({ freq: 92, end: 210, type: "sawtooth", seconds: 1.15, gain: 0.045 });
  tone({ freq: 138, end: 296, type: "triangle", seconds: 1.15, gain: 0.05, delay: 0.05 });
  noiseBurst({ seconds: 0.5, gain: 0.05, lowpass: 500, delay: 0.1 });
}

/** The little arpeggio that celebrates a finished escape. */
export function playEscapeChime() {
  [523, 659, 784, 1046, 1318].forEach((freq, i) => {
    tone({ freq, type: "sine", seconds: 0.42, gain: 0.13, delay: 0.55 + i * 0.16 });
  });
}

/** A faint clock tick, used by the pocket watch easter egg. */
export function playTickTock() {
  tone({ freq: 1500, type: "square", seconds: 0.03, gain: 0.04 });
  tone({ freq: 1100, type: "square", seconds: 0.03, gain: 0.04, delay: 0.28 });
  tone({ freq: 1500, type: "square", seconds: 0.03, gain: 0.04, delay: 0.56 });
}
