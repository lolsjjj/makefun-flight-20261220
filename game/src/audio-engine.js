// AURORA POST — built in-window 2026-12-20 by builder C (screens, input, audio & main loop).
// Procedural WebAudio: engine drone tied to throttle, beacon chimes, touchdown
// thud, debrief fanfare and stall/icing warnings. No audio assets, and every
// entry point is wrapped so a silent or blocked context never breaks the game.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineSub = null;
  let engineGain = null;
  let engineFilter = null;
  let noiseGain = null;
  let muted = false;
  let lastWarningAt = 0;

  function noiseBuffer() {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      // Pinkish noise: integrate white noise lightly for a prop-wash rumble.
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last * 1.6;
    }
    return buffer;
  }

  function start() {
    try {
      if (ctx) {
        if (ctx.state === 'suspended') ctx.resume();
        return;
      }
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      ctx = new AudioCtor();

      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      // A gentle compressor keeps engine + chime + thud stacks from clipping
      // on small laptop speakers when several cues land in the same frame.
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 24;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;
      master.connect(compressor);
      compressor.connect(ctx.destination);

      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineFilter.Q.value = 0.8;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineFilter.connect(engineGain);
      engineGain.connect(master);

      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 58;
      engineOsc.connect(engineFilter);
      engineOsc.start();

      engineSub = ctx.createOscillator();
      engineSub.type = 'sine';
      engineSub.frequency.value = 29;
      engineSub.connect(engineFilter);
      engineSub.start();

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer();
      noise.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 640;
      noiseFilter.Q.value = 0.5;
      noiseGain = ctx.createGain();
      noiseGain.gain.value = 0;
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(master);
      noise.start();
    } catch {
      ctx = null; // silent mode: every other call becomes a no-op
    }
  }

  function setEngine(throttle = 0, speed = 0, onGround = false) {
    try {
      if (!ctx || !engineOsc) return;
      const t = ctx.currentTime;
      const thr = Math.max(0, Math.min(1, throttle));
      const freq = 52 + thr * 96 + Math.min(speed, 90) * 0.35;
      engineOsc.frequency.setTargetAtTime(freq, t, 0.08);
      engineSub.frequency.setTargetAtTime(freq / 2, t, 0.08);
      engineFilter.frequency.setTargetAtTime(320 + thr * 900, t, 0.1);
      const parked = onGround && thr < 0.02;
      const level = parked ? 0.004 : 0.02 + thr * 0.085;
      engineGain.gain.setTargetAtTime(level, t, 0.12);
      noiseGain.gain.setTargetAtTime(parked ? 0 : 0.008 + thr * 0.05 + Math.min(speed, 90) * 0.0006, t, 0.15);
    } catch {
      /* engine sound is decorative */
    }
  }

  function tone(freq, { type = 'sine', gain = 0.16, attack = 0.01, decay = 0.5, delay = 0, slideTo = null } = {}) {
    try {
      if (!ctx || !master) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + decay);
      env.gain.setValueAtTime(0, t0);
      env.gain.linearRampToValueAtTime(gain, t0 + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      osc.connect(env);
      env.connect(master);
      osc.start(t0);
      osc.stop(t0 + decay + 0.05);
    } catch {
      /* ignore */
    }
  }

  function noiseBurst({ gain = 0.3, decay = 0.35, cutoff = 240 } = {}) {
    try {
      if (!ctx || !master) return;
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const env = ctx.createGain();
      const t0 = ctx.currentTime;
      env.gain.setValueAtTime(gain, t0);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      source.connect(filter);
      filter.connect(env);
      env.connect(master);
      source.start(t0);
      source.stop(t0 + decay + 0.05);
    } catch {
      /* ignore */
    }
  }

  function chime() {
    // Beacon ring threaded: a bright two-note bell, wings charging.
    tone(1318.5, { type: 'sine', gain: 0.14, decay: 0.7 });
    tone(1975.5, { type: 'sine', gain: 0.1, decay: 0.9, delay: 0.07 });
    tone(659.3, { type: 'triangle', gain: 0.06, decay: 0.5 });
  }

  function thud() {
    // Touchdown: airframe thump plus a low sine sag.
    noiseBurst({ gain: 0.34, decay: 0.32, cutoff: 220 });
    tone(92, { type: 'sine', gain: 0.28, decay: 0.4, slideTo: 42 });
  }

  function fanfare() {
    // Debrief arpeggio — mail delivered under the aurora.
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      tone(freq, { type: 'triangle', gain: 0.15, decay: 0.85, delay: i * 0.13 });
    });
    tone(1318.5, { type: 'sine', gain: 0.1, decay: 1.2, delay: 0.55 });
  }

  function warning() {
    try {
      const now = performance.now();
      if (now - lastWarningAt < 1600) return; // never nag faster than this
      lastWarningAt = now;
    } catch {
      /* fall through and beep */
    }
    tone(440, { type: 'square', gain: 0.05, decay: 0.16 });
    tone(440, { type: 'square', gain: 0.05, decay: 0.16, delay: 0.22 });
  }

  function toggleMute() {
    muted = !muted;
    try {
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.03);
    } catch {
      /* ignore */
    }
    return muted;
  }

  return {
    start,
    setEngine,
    chime,
    thud,
    fanfare,
    warning,
    toggleMute,
    get muted() {
      return muted;
    },
  };
}
