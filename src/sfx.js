// Tiny code-generated chiptune SFX.
// STUB: no-ops. The SFX work replaces the internals, keeping this API.
// Names: 'pour', 'till', 'splash', 'pow', 'creak', 'coin', 'tap', 'bell'
let muted = false;
export const sfx = {
  play(name) {},
  setMuted(m) { muted = !!m; try { localStorage.setItem('lastorders.muted', muted ? '1' : '0'); } catch {} },
  isMuted() { return muted; },
  unlock() {}, // call on first user tap (mobile audio unlock)
};
