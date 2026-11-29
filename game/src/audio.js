// Tiny synthesised sounds (WebAudio oscillators, no files): a thud on a hit,
// a clink on a block, a boom on a KO. Silent until the first key or click.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }
  function blip(freq, dur, type, gain) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }
  return {
    unlock() {
      ensure();
    },
    hit() {
      blip(120, 0.12, 'square', 0.12);
      blip(70, 0.16, 'sine', 0.18);
    },
    block() {
      blip(880, 0.06, 'triangle', 0.1);
    },
    ko() {
      blip(55, 0.5, 'sine', 0.25);
      blip(110, 0.3, 'square', 0.1);
    },
    jump() {
      blip(300, 0.08, 'sine', 0.05);
    },
  };
}
