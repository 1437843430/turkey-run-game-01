// Sound, synthesised with WebAudio only: no audio files, no network.
// Every effect is a short oscillator or noise burst with an envelope.
// The context is created on the first user gesture, so browsers that
// block autoplay never hear a sound they did not ask for.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function gobble() {
    tone(320, 0.09, 'square', 0.08, 180);
    setTimeout(() => tone(260, 0.09, 'square', 0.08, 150), 90);
    setTimeout(() => tone(380, 0.14, 'square', 0.09, 220), 180);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    jump() { tone(280, 0.16, 'sine', 0.1, 620); },
    dash() { tone(500, 0.12, 'sawtooth', 0.06, 900); },
    pickup() { tone(660, 0.08, 'sine', 0.1, 880); setTimeout(() => tone(990, 0.1, 'sine', 0.09), 70); },
    hit() { tone(140, 0.25, 'sawtooth', 0.14, 60); },
    stage() { tone(523, 0.12, 'triangle', 0.1); setTimeout(() => tone(784, 0.18, 'triangle', 0.1), 120); },
    farmer() { gobble(); tone(110, 0.3, 'sawtooth', 0.08, 90); },
    escaped() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 130));
    },
    caught() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.1), i * 150));
    },
  };
}
