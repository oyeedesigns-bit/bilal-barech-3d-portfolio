/**
 * Optional 100% procedural Web Audio soundscape for the living winter mountain ecosystem:
 * - Soft pine-ridge mountain wind (filtered noise with slow wind-gust modulation)
 * - Gentle alpine river water & distant waterfall murmur
 * - Occasional distant mountain bird call harmonic sweep
 * Strictly muted by default and activated only via explicit user toggle.
 */
export interface NatureAudioEngine {
  isPlaying: () => boolean;
  toggle: () => Promise<boolean>;
  dispose: () => void;
}

export function createNatureAudioEngine(): NatureAudioEngine {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let windFilter: BiquadFilterNode | null = null;
  let windGain: GainNode | null = null;
  let birdTimerId = 0;
  let modTimerId = 0;
  let playing = false;

  const scheduleBirdChirp = () => {
    if (!ctx || !masterGain || !playing) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

    const baseFreq = 1650 + Math.random() * 950;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, now + 0.24);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.016, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    if (pan) {
      pan.pan.value = (Math.random() - 0.5) * 1.4;
      osc.connect(env).connect(pan).connect(masterGain);
    } else {
      osc.connect(env).connect(masterGain);
    }

    osc.start(now);
    osc.stop(now + 0.28);

    birdTimerId = window.setTimeout(scheduleBirdChirp, 4500 + Math.random() * 6500);
  };

  const startContext = async () => {
    if (!ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;

      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);

      // 3-second looped filtered brown/pink noise buffer
      const bufferLen = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.6;
      }

      // Layer 1: Mountain Wind across pine ridges
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 310;
      windFilter.Q.value = 1.6;

      windGain = ctx.createGain();
      windGain.gain.value = 0.24;

      windSrc.connect(windFilter).connect(windGain).connect(masterGain);
      windSrc.start();

      // Layer 2: Flowing Alpine River & Rapids murmur
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = noiseBuffer;
      waterSrc.loop = true;

      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.value = 980;
      waterFilter.Q.value = 0.85;

      const waterGain = ctx.createGain();
      waterGain.gain.value = 0.085;

      waterSrc.connect(waterFilter).connect(waterGain).connect(masterGain);
      waterSrc.start();

      // Layer 3: High-ridge soft conifer needle air rush
      const ridgeSrc = ctx.createBufferSource();
      ridgeSrc.buffer = noiseBuffer;
      ridgeSrc.loop = true;

      const ridgeFilter = ctx.createBiquadFilter();
      ridgeFilter.type = 'bandpass';
      ridgeFilter.frequency.value = 620;
      ridgeFilter.Q.value = 2.1;

      const ridgeGain = ctx.createGain();
      ridgeGain.gain.value = 0.045;

      ridgeSrc.connect(ridgeFilter).connect(ridgeGain).connect(masterGain);
      ridgeSrc.start();

      // Subtle slow wind swell modulation
      let step = 0;
      modTimerId = window.setInterval(() => {
        if (!ctx || !windFilter || !windGain || !playing) return;
        step += 0.25;
        const swell = Math.sin(step * 0.42) * 0.5 + 0.5;
        const now = ctx.currentTime;
        windFilter.frequency.setTargetAtTime(240 + swell * 240, now, 0.8);
        windGain.gain.setTargetAtTime(0.16 + swell * 0.14, now, 0.8);
        ridgeGain.gain.setTargetAtTime(0.03 + swell * 0.04, now, 0.9);
      }, 450);
    }

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    if (masterGain && ctx) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.55, ctx.currentTime, 0.35);
    }
    playing = true;
    window.clearTimeout(birdTimerId);
    birdTimerId = window.setTimeout(scheduleBirdChirp, 1400);
    return true;
  };

  const stopAudio = () => {
    playing = false;
    window.clearTimeout(birdTimerId);
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.22);
    }
  };

  return {
    isPlaying: () => playing,
    toggle: async () => {
      if (playing) {
        stopAudio();
        return false;
      }
      return startContext();
    },
    dispose: () => {
      playing = false;
      window.clearTimeout(birdTimerId);
      window.clearInterval(modTimerId);
      if (ctx) {
        ctx.close().catch(() => {
          // ignore close errors
        });
        ctx = null;
      }
    },
  };
}
