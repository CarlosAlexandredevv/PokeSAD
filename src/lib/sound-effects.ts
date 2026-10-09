// Web Audio API Retro 8-bit Sound Effects Engine
// Ausente ou diferente de "1" = desligado.

export const SFX_COOKIE = "pokesad-sfx";
export const BGM_COOKIE = "pokesad-bgm";
export const SFX_VOL_COOKIE = "pokesad-sfx-vol";
export const BGM_VOL_COOKIE = "pokesad-bgm-vol";

export function soundCookieEnabled(name: string): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").includes(`${name}=1`);
}

export function writeSoundCookie(name: string, enabled: boolean) {
  document.cookie = `${name}=${enabled ? "1" : "0"}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function parseSoundVolume(raw: string | undefined): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 100;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function readSoundVolume(name: string): number {
  if (typeof document === "undefined") return 100;
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return parseSoundVolume(entry?.slice(name.length + 1));
}

export function writeSoundVolume(name: string, value: number) {
  const clamped = parseSoundVolume(String(value));
  document.cookie = `${name}=${clamped}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

function sfxGain(base: number): number {
  return base * (readSoundVolume(SFX_VOL_COOKIE) / 100);
}

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Classic Game Boy / Pokemon Menu Selection "Bip-Bip" sound
 */
export function playRetroSelectSound() {
  if (!soundCookieEnabled(SFX_COOKIE)) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const level = sfxGain(0.1);
    if (level <= 0) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "square";
    // Quick rising 8-bit arpeggio
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.setValueAtTime(880.00, now + 0.04); // A5
    osc.frequency.setValueAtTime(1174.66, now + 0.08); // D6

    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.14);
  } catch {
    // Ignore audio errors on uninitialized contexts
  }
}

/**
 * Classic Pokemon Battle / Character Selection Confirm Fanfare
 */
export function playRetroConfirmSound() {
  if (!soundCookieEnabled(SFX_COOKIE)) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const level = sfxGain(0.12);
    if (level <= 0) return;

    const now = ctx.currentTime;

    // First high ping
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "square";
    osc1.frequency.setValueAtTime(659.25, now); // E5
    osc1.frequency.setValueAtTime(987.77, now + 0.05); // B5
    osc1.frequency.setValueAtTime(1318.51, now + 0.1); // E6

    gain1.gain.setValueAtTime(level, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.22);
  } catch {
    // Ignore
  }
}

/**
 * Pokemon Cry / Hop Chirp Sound Effect
 */
export function playRetroHopSound() {
  if (!soundCookieEnabled(SFX_COOKIE)) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const level = sfxGain(0.15);
    if (level <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.16);

    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.16);
  } catch {
    // Ignore
  }
}
