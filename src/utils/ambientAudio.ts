import { AmbientSoundType } from '../types/book';

/**
 * Lightweight zero-asset procedural Web Audio engine for cozy reading soundscapes
 * and gentle paper page-turn foley. Runs entirely on the browser audio thread (0 UI lag).
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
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

    const durationSec = 4;
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Generate smooth colored noise tailored to each cozy environment
    let lastOut = 0;
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'rain') {
        // Soft pink-ish rain
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.02) * 0.55;
      } else if (type === 'fireplace') {
        // Deep brown hearth rumble + tiny soft crackles
        lastOut = (lastOut + 0.025 * white) / 1.025;
        const crackle = Math.random() > 0.9994 ? (Math.random() - 0.5) * 0.55 : 0;
        data[i] = lastOut * 2.4 + crackle;
      } else {
        // Gentle night breeze (low-passed brown noise)
        lastOut = (lastOut + 0.015 * white) / 1.015;
        const swell = 0.72 + 0.28 * Math.sin((i / length) * Math.PI * 2);
        data[i] = lastOut * 2.2 * swell;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (type === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.6;
    } else if (type === 'fireplace') {
      filter.type = 'lowpass';
      filter.frequency.value = 480;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    const targetVol = type === 'rain' ? 0.14 : type === 'fireplace' ? 0.18 : 0.16;
    gain.gain.exponentialRampToValueAtTime(targetVol, ctx.currentTime + 0.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.activeSource = src;
    this.activeGain = gain;
  }

  public stopAmbient(): void {
    const ctx = this.ctx;
    if (this.activeSource && this.activeGain && ctx) {
      try {
        const g = this.activeGain;
        const s = this.activeSource;
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setValueAtTime(Math.max(0.001, g.gain.value), ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
        window.setTimeout(() => {
          try {
            s.stop();
            s.disconnect();
          } catch {
            // ignore
          }
        }, 280);
      } catch {
        // ignore
      }
    }
    this.activeSource = null;
    this.activeGain = null;
    this.currentType = 'off';
  }

  public playPageTurn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const duration = 0.085;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.22;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.value = 0.16;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }
}

export const ambientAudio = new AmbientAudioEngine();

export const AMBIENT_SOUND_LABELS: Record<AmbientSoundType, string> = {
  off: 'Tắt nhạc nền',
  rain: 'Mưa rơi êm',
  fireplace: 'Lò sưởi ấm',
  'night-wind': 'Gió đêm nhẹ',
};
