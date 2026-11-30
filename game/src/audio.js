// Tiny synthesised sound effects (Web Audio, no audio files): a cannon boom is
// filtered noise, a splash is a falling tone, loot is a little arpeggio.
// Created lazily on the first user gesture; M mutes.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (ctx === null) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = undefined;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx || null;
  }
  function noiseBurst(duration, freq, gain) {
    const ac = ensure();
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = freq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(ac.destination);
    src.start();
  }
  function tone(freq0, freq1, duration, gain, type = 'sine') {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq0, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), ac.currentTime + duration);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + duration);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    boom() { noiseBurst(0.35, 320, 0.5); tone(120, 40, 0.3, 0.3, 'triangle'); },
    hit() { noiseBurst(0.2, 900, 0.35); },
    splash() { tone(500, 120, 0.35, 0.15); },
    loot() { tone(660, 660, 0.09, 0.2); setTimeout(() => tone(880, 880, 0.09, 0.2), 90); setTimeout(() => tone(1320, 1320, 0.14, 0.2), 180); },
    sink() { noiseBurst(0.7, 240, 0.4); tone(300, 60, 0.7, 0.2, 'sawtooth'); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.25, 0.22), i * 140)); },
  };
}
