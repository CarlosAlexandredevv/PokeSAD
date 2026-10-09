"use client";

// 8-bit Chiptune Frequencies
const NOTES: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50,
  _: 0,
};

// Iconic Pokemon Opening / Route 1 Chiptune track (Melody + Bass)
const TRACK: { m: string; b: string; d: number }[] = [
  // Intro Fanfare
  { m: "G4", b: "G3", d: 160 }, { m: "_", b: "_", d: 50 },
  { m: "G4", b: "G3", d: 160 }, { m: "_", b: "_", d: 50 },
  { m: "G4", b: "G3", d: 160 }, { m: "_", b: "_", d: 50 },
  { m: "C5", b: "C4", d: 400 }, { m: "_", b: "_", d: 100 },
  { m: "G4", b: "E3", d: 200 }, { m: "A4", b: "F3", d: 200 },
  { m: "B4", b: "G3", d: 200 }, { m: "C5", b: "A3", d: 200 },
  { m: "D5", b: "B3", d: 420 }, { m: "_", b: "_", d: 120 },
  // Main Theme Theme
  { m: "E5", b: "C3", d: 240 }, { m: "D5", b: "G3", d: 240 },
  { m: "C5", b: "E3", d: 240 }, { m: "B4", b: "G3", d: 240 },
  { m: "C5", b: "C4", d: 340 }, { m: "G4", b: "E3", d: 240 },
  { m: "E4", b: "C3", d: 340 }, { m: "_", b: "_", d: 140 },
  // Second Bar
  { m: "A4", b: "F3", d: 200 }, { m: "B4", b: "G3", d: 200 },
  { m: "C5", b: "A3", d: 300 }, { m: "D5", b: "B3", d: 200 },
  { m: "E5", b: "C4", d: 340 }, { m: "D5", b: "G3", d: 240 },
  { m: "C5", b: "C3", d: 420 }, { m: "_", b: "_", d: 180 },
  // Third Bar
  { m: "G4", b: "C3", d: 200 }, { m: "C5", b: "E3", d: 200 },
  { m: "E5", b: "G3", d: 200 }, { m: "G5", b: "C4", d: 400 },
  { m: "F5", b: "D4", d: 200 }, { m: "E5", b: "C4", d: 200 },
  { m: "D5", b: "G3", d: 340 }, { m: "_", b: "_", d: 140 },
  { m: "D5", b: "G3", d: 200 }, { m: "E5", b: "A3", d: 200 },
  { m: "F5", b: "B3", d: 300 }, { m: "D5", b: "G3", d: 200 },
  { m: "C5", b: "C4", d: 520 }, { m: "_", b: "_", d: 300 },
];

class RetroBgmEngine {
  private audioCtx: AudioContext | null = null;
  private isPlaying = false;
  private timeoutId: NodeJS.Timeout | null = null;
  private step = 0;
  private volume = 1;
  private listeners: Set<(playing: boolean) => void> = new Set();

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === "suspended") {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  private playVoice(freq: number, type: OscillatorType, durSec: number, volume: number, ctx: AudioContext) {
    if (freq <= 0 || volume <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec * 0.95);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durSec);
  }

  private tick = () => {
    if (!this.isPlaying) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const current = TRACK[this.step];
    const durSec = current.d / 1000;

    const melodyFreq = NOTES[current.m] || 0;
    if (melodyFreq > 0) {
      this.playVoice(melodyFreq, "square", durSec, 0.09 * this.volume, ctx);
    }

    const bassFreq = NOTES[current.b] || 0;
    if (bassFreq > 0) {
      this.playVoice(bassFreq, "triangle", durSec, 0.12 * this.volume, ctx);
    }

    this.step = (this.step + 1) % TRACK.length;
    this.timeoutId = setTimeout(this.tick, current.d);
  };

  public start() {
    if (this.isPlaying) return;
    const ctx = this.getContext();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume();
    }
    this.isPlaying = true;
    this.notify();
    this.tick();
  }

  public stop() {
    this.isPlaying = false;
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.notify();
  }

  public toggle() {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.start();
    }
  }

  public setVolume(percent: number) {
    this.volume = Math.min(1, Math.max(0, percent / 100));
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public subscribe(cb: (playing: boolean) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      listener(this.isPlaying);
    }
  }
}

export const retroBgm = new RetroBgmEngine();
