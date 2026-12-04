import { AmbientSoundType } from '../types/book';

/**
 * Whisper-soft, cozy library Web Audio soundscape engine.
 * Designed specifically for quiet reading (zero harsh static, zero external files, 0 UI lag).
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];
  private activeStoppers: Array<() => void> = [];
  private masterGain: GainNode | null = null;
  private currentType: AmbientSoundType = 'off';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setAmbient(type: AmbientSoundType): void {
    if (type === this.currentType) return;
    this.stopAmbient();
    this.currentType = type;
    if (type === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeNodes.push(master);

    if (type === 'night-wind') {
      // Whisper-soft warm harmonic library pad (pure sine waves breathing slowly — zero static!)
      const freqs = [130.81, 196.0, 246.94, 293.66]; // Warm Cmaj9 (C3, G3, B3, D4)
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;

        const oscGain = ctx.createGain();
        oscGain.gain.value = idx === 0 ? 0.24 : 0.14;

        // Gentle breathing LFO per voice
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.055 + idx * 0.017;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.05;
        lfo.connect(lfoGain);
        lfoGain.connect(oscGain.gain);

        osc.connect(oscGain);
        oscGain.connect(master);
        osc.start();
        lfo.start();

        this.activeNodes.push(osc, oscGain, lfo, lfoGain);
        this.activeStoppers.push(() => {
          osc.stop();
          lfo.stop();
        });
      });

      master.gain.exponentialRampToValueAtTime(0.032, ctx.currentTime + 1.2);
      return;
    }

    // Soft filtered natural noise for distant rain or quiet hearth (long 6s seamless crossfaded buffer)
    const durationSec = 6;
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let brown = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Seamless loop envelope at edges
      const fadeLen = Math.floor(sampleRate * 0.15);
      const edge =
        i < fadeLen
          ? i / fadeLen
          : i > length - fadeLen
            ? (length - i) / fadeLen
            : 1;

      if (type === 'rain') {
        // Ultra-smooth soft pink rain heard from behind a closed window
        b0 = 0.99765 * b0 + white * 0.022;
        b1 = 0.963 * b1 + white * 0.018;
        b2 = 0.85 * b2 + white * 0.015;
        data[i] = (b0 + b1 + b2) * 0.32 * edge;
      } else {
        // Quiet warm fireplace: gentle deep rumble + very soft muffled wood pops
        brown = (brown + 0.014 * white) / 1.014;
        const softPop =
          Math.random() > 0.99982 ? (Math.random() - 0.5) * 0.12 : 0;
        data[i] = (brown * 0.9 + softPop) * edge;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    // Two-stage gentle low-pass filter to remove ALL harsh high-frequency hiss
    const lp1 = ctx.createBiquadFilter();
    lp1.type = 'lowpass';
    lp1.frequency.value = type === 'rain' ? 380 : 210;
    lp1.Q.value = 0.5;

    const lp2 = ctx.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = type === 'rain' ? 520 : 260;
    lp2.Q.value = 0.5;

    src.connect(lp1);
    lp1.connect(lp2);
    lp2.connect(master);
    src.start();

    const targetVol = type === 'rain' ? 0.045 : 0.042;
    master.gain.exponentialRampToValueAtTime(targetVol, ctx.currentTime + 1.0);

    this.activeNodes.push(src, lp1, lp2);
    this.activeStoppers.push(() => src.stop());
  }

  public stopAmbient(): void {
    const ctx = this.ctx;
    const stoppers = this.activeStoppers;
    const nodes = this.activeNodes;
    const master = this.masterGain;

    this.activeStoppers = [];
    this.activeNodes = [];
    this.masterGain = null;
    this.currentType = 'off';

    if (master && ctx) {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(
          Math.max(0.0001, master.gain.value),
          ctx.currentTime
        );
        master.gain.exponentialRampToValueAtTime(
          0.0001,
          ctx.currentTime + 0.35
        );
        window.setTimeout(() => {
          stoppers.forEach((fn) => {
            try {
              fn();
            } catch {
              // ignore
            }
          });
          nodes.forEach((n) => {
            try {
              n.disconnect();
            } catch {
              // ignore
            }
          });
        }, 380);
      } catch {
        // ignore
      }
    }
  }

  public playPageTurn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const duration = 0.075;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.12;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950;

    const gain = ctx.createGain();
    gain.gain.value = 0.05;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }
}

export const ambientAudio = new AmbientAudioEngine();

export const AMBIENT_SOUND_LABELS: Record<AmbientSoundType, string> = {
  off: 'Tắt nhạc nền',
  rain: 'Mưa ngoài hiên',
  fireplace: 'Lò sưởi êm',
  'night-wind': 'Nhạc thiền nhẹ',
};
