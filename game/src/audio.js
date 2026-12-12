// Procedural sound: soft stone footsteps, brass keys, a gate that sings open.
// No audio files — every note is synthesized, so the game plays offline.

export function createSoundBank() {
  let context = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === "suspended") context.resume();
      return true;
    }
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return false;
    context = new Factory();
    master = context.createGain();
    master.gain.value = 0.32;
    master.connect(context.destination);
    return true;
  }

  function tone(freq, seconds, type, gain, slideTo) {
    if (muted || !ensureContext()) return;
    const at = context.currentTime;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + seconds);
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(gain, at + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(amp);
    amp.connect(master);
    osc.start(at);
    osc.stop(at + seconds + 0.05);
  }

  function noiseBurst(seconds, gain, filterFreq) {
    if (muted || !ensureContext()) return;
    const at = context.currentTime;
    const frames = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = filterFreq;
    const amp = context.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    source.start(at);
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    step(dashing) {
      noiseBurst(0.07, dashing ? 0.1 : 0.055, dashing ? 900 : 620);
    },
    bump() {
      tone(96, 0.12, "sine", 0.16, 64);
      noiseBurst(0.08, 0.08, 420);
    },
    chalk() {
      noiseBurst(0.14, 0.12, 2600);
    },
    key() {
      tone(880, 0.22, "triangle", 0.2);
      setTimeout(() => tone(1318, 0.34, "triangle", 0.18), 90);
      setTimeout(() => tone(1760, 0.4, "sine", 0.1), 190);
    },
    brazier() {
      noiseBurst(0.5, 0.16, 1400);
      tone(196, 0.55, "sine", 0.12, 294);
    },
    wispHit() {
      tone(740, 0.4, "sawtooth", 0.07, 180);
      noiseBurst(0.3, 0.14, 900);
    },
    gateLocked() {
      tone(164, 0.3, "square", 0.06);
      setTimeout(() => tone(147, 0.36, "square", 0.06), 150);
    },
    gateOpen() {
      [392, 523, 659, 784, 1046].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.65, "triangle", 0.16), i * 130);
      });
    },
    depthClear() {
      [523, 659, 784].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.5, "sine", 0.15), i * 140);
      });
    },
    victory() {
      [392, 523, 659, 784, 1046, 1318].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.9, "triangle", 0.16), i * 170);
      });
    },
  };
}
