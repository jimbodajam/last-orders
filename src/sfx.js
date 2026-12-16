// Tiny code-generated chiptune SFX (Web Audio, no audio files).
// Names: 'pour', 'till', 'splash', 'pow', 'creak', 'coin', 'tap', 'bell'
// Call sfx.unlock() from a user gesture; until then play() does nothing.

const MUTE_KEY = 'lastorders.muted';

let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch {}

let ctx = null;
let master = null;
const buffers = new Map();

// --- synth helpers ---------------------------------------------------------

const sine = (p) => Math.sin(2 * Math.PI * p);
const square = (p) => (p % 1 < 0.5 ? 1 : -1);
const saw = (p) => 2 * (p % 1) - 1;
const noise = () => Math.random() * 2 - 1;
const decay = (t, tau) => (t < 0 ? 0 : Math.exp(-t / tau));
const sweep = (a, b, x) => a * Math.pow(b / a, Math.min(1, x));

// Oscillator that keeps its own phase, so the frequency can change smoothly.
function osc(wave, rate) {
  let phase = 0;
  return (freq) => wave((phase += freq / rate));
}

// One-pole low-pass, mostly to take the hiss off noise.
function lowpass(rate) {
  let y = 0;
  return (x, cutoff) => (y += (1 - Math.exp((-2 * Math.PI * cutoff) / rate)) * (x - y));
}

// --- the sounds ------------------------------------------------------------
// Each entry: [seconds, rate => (t => sample)]. Levels are normalised later,
// so only the balance inside a sound matters. Phone speakers have no bass, so
// nothing important sits much below 200 Hz.

const SOUNDS = {
  pour: [0.6, (rate) => {
    const glug = osc(sine, rate);
    const fizz = lowpass(rate);
    return (t) => {
      const u = (t % 0.11) / 0.11; // one glug every 110 ms
      const base = 260 + t * 500;  // pitch climbs as the glass fills
      return glug(base * (1 + u * 1.2)) * Math.sin(Math.PI * u) ** 0.5
        + fizz(noise(), 3000) * 0.35 * Math.min(1, t * 8);
    };
  }],

  till: [0.6, (rate) => {
    const a = osc(square, rate);
    const b = osc(sine, rate);
    const c = osc(sine, rate);
    return (t) => {
      const clunk = noise() * (decay(t, 0.012) + decay(t - 0.07, 0.012));
      const d = t - 0.12;
      const ding = d < 0 ? 0
        : (a(2093) * 0.25 + b(2637) * 0.6 + c(3520) * 0.35) * decay(d, 0.14);
      return clunk * 0.7 + ding;
    };
  }],

  splash: [0.55, (rate) => {
    const wet = lowpass(rate);
    const hurl = osc(saw, rate);
    return (t) => {
      const retch = t < 0.14 ? hurl(sweep(420, 160, t / 0.14)) * 0.7 : 0;
      const s = t - 0.1;
      if (s < 0) return retch;
      const splat = wet(noise(), sweep(6000, 400, s / 0.35)) * 2;
      const drips = 0.6 + 0.4 * square(s * 23);
      return retch + splat * drips * decay(s, 0.12);
    };
  }],

  pow: [0.3, (rate) => {
    const thud = osc(square, rate);
    const crunch = lowpass(rate);
    return (t) => thud(sweep(420, 70, t / 0.18)) * decay(t, 0.08)
      + crunch(noise(), 4500) * 2 * decay(t, 0.05);
  }],

  // Stick-slip hinge: a wobbling train of clicks, each ringing the "wood".
  creak: [0.7, (rate) => {
    let phase = 0;
    let since = 0;
    return (t) => {
      const speed = 55 + 90 * Math.sin((Math.PI * t) / 0.7) + 12 * sine(t * 9);
      phase += speed / rate;
      since += 1 / rate;
      if (phase >= 1) { phase -= 1; since = 0; }
      const ring = (sine(since * 750) + 0.6 * sine(since * 1730)) * decay(since, 0.004);
      return ring * Math.min(1, t * 20, (0.7 - t) * 10);
    };
  }],

  coin: [0.35, (rate) => {
    const a = osc(square, rate);
    return (t) => (t < 0.07
      ? a(988)
      : a(1319) * decay(t - 0.07, 0.1));
  }],

  tap: [0.06, (rate) => {
    const a = osc(square, rate);
    return (t) => a(sweep(600, 1200, t / 0.06)) * decay(t, 0.025);
  }],

  // Brass hand bell behind the bar, rung three times.
  bell: [1.6, (rate) => {
    const partials = [[880, 1], [1760, 0.5], [2112, 0.6], [2992, 0.35], [4224, 0.2]]
      .map(([freq, amp]) => ({ freq, amp, o: osc(sine, rate) }));
    return (t) => {
      const strike = t < 0.44 ? t % 0.22 : t - 0.44;
      const tau = t < 0.44 ? 0.25 : 0.4;
      let s = 0;
      for (const p of partials) s += p.o(p.freq) * p.amp;
      return s * decay(strike, tau) * Math.min(1, strike * 500 + 0.3);
    };
  }],
};

function render(seconds, make) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate);
  const data = buffer.getChannelData(0);
  const sample = make(rate);
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    data[i] = sample(i / rate);
    peak = Math.max(peak, Math.abs(data[i]));
  }
  // Normalise to nearly full scale, with a short fade out to avoid clicks.
  const gain = peak > 0 ? 0.9 / peak : 0;
  const fade = Math.floor(rate * 0.008);
  for (let i = 0; i < data.length; i++) {
    data[i] *= gain * Math.min(1, (data.length - 1 - i) / fade);
  }
  return buffer;
}

function start(buffer) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(master);
  source.start();
}

// --- public API ------------------------------------------------------------

export const sfx = {
  play(name) {
    const buffer = buffers.get(name);
    if (!buffer || muted) return;
    try {
      // iOS suspends the context after a phone lock or call.
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      start(buffer);
    } catch {}
  },

  setMuted(m) {
    muted = !!m;
    if (master) master.gain.value = muted ? 0 : 1; // cuts anything mid-play
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
  },

  isMuted() { return muted; },

  // Call on a user tap (mobile audio unlock). Safe to call more than once.
  unlock() {
    try {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 1;
        master.connect(ctx.destination);
      }
      if (ctx.state !== 'running') {
        ctx.resume().catch(() => {});
        start(ctx.createBuffer(1, 1, ctx.sampleRate)); // wakes older iOS
      }
      if (!buffers.size) {
        for (const [name, [seconds, make]] of Object.entries(SOUNDS)) {
          buffers.set(name, render(seconds, make));
        }
      }
    } catch {}
  },
};
