"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/8bit/button";

// Iconic 8-bit Pokémon Theme sequence (Opening / Route theme inspired chiptune melody)
const NOTE_FREQS: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  REST: 0,
};

// 8-bit Pokemon Title / Route 1 Melody & Bassline sequence
const MELODY: { note: string; dur: number }[] = [
  // Intro Fanfare
  { note: "G4", dur: 0.15 }, { note: "REST", dur: 0.05 },
  { note: "G4", dur: 0.15 }, { note: "REST", dur: 0.05 },
  { note: "G4", dur: 0.15 }, { note: "REST", dur: 0.05 },
  { note: "C5", dur: 0.4 },  { note: "REST", dur: 0.1 },
  { note: "G4", dur: 0.2 },  { note: "A4", dur: 0.2 },
  { note: "B4", dur: 0.2 },  { note: "C5", dur: 0.2 },
  { note: "D5", dur: 0.4 },  { note: "REST", dur: 0.1 },
  // Main Motif
  { note: "E5", dur: 0.25 }, { note: "D5", dur: 0.25 },
  { note: "C5", dur: 0.25 }, { note: "B4", dur: 0.25 },
  { note: "C5", dur: 0.35 }, { note: "G4", dur: 0.25 },
  { note: "E4", dur: 0.35 }, { note: "REST", dur: 0.15 },
  // Repeat Loop section
  { note: "A4", dur: 0.2 },  { note: "B4", dur: 0.2 },
  { note: "C5", dur: 0.3 },  { note: "D5", dur: 0.2 },
  { note: "E5", dur: 0.35 }, { note: "D5", dur: 0.25 },
  { note: "C5", dur: 0.4 },  { note: "REST", dur: 0.2 },
  // Second phrase
  { note: "G4", dur: 0.2 },  { note: "C5", dur: 0.2 },
  { note: "E5", dur: 0.2 },  { note: "G5", dur: 0.4 },
  { note: "F5", dur: 0.2 },  { note: "E5", dur: 0.2 },
  { note: "D5", dur: 0.35 }, { note: "REST", dur: 0.15 },
  { note: "D5", dur: 0.2 },  { note: "E5", dur: 0.2 },
  { note: "F5", dur: 0.3 },  { note: "D5", dur: 0.2 },
  { note: "C5", dur: 0.5 },  { note: "REST", dur: 0.3 },
];

export function RetroBgmPlayer() {
  const [isPlaying, setIsPlaying] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isPlayingRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  // Play chiptune note with 8-bit Game Boy square wave
  const playNote = (freq: number, duration: number, ctx: AudioContext, gainNode: GainNode) => {
    if (freq <= 0) return;

    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();

    // 8-bit Game Boy authentic sound (Square wave)
    osc.type = "square";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    // Chiptune envelope: crisp attack and decay
    noteGain.gain.setValueAtTime(0.1, ctx.currentTime);
    noteGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration * 0.95);

    osc.connect(noteGain);
    noteGain.connect(gainNode);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  };

  const startChiptuneLoop = useCallback(() => {
    if (isPlayingRef.current) return;

    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }

    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    if (!masterGainRef.current) {
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.12, ctx.currentTime);
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;
    }

    isPlayingRef.current = true;
    setIsPlaying(true);

    let noteIndex = 0;

    const scheduleNext = () => {
      if (!isPlayingRef.current) return;

      const item = MELODY[noteIndex];
      const freq = NOTE_FREQS[item.note] || 0;
      if (masterGainRef.current && audioCtxRef.current) {
        playNote(freq, item.dur, audioCtxRef.current, masterGainRef.current);
      }

      noteIndex = (noteIndex + 1) % MELODY.length;
      timerRef.current = setTimeout(scheduleNext, item.dur * 1000);
    };

    scheduleNext();
  }, []);

  const stopChiptune = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const toggleMusic = () => {
    if (isPlayingRef.current) {
      stopChiptune();
    } else {
      startChiptuneLoop();
    }
  };

  useEffect(() => {
    // Attempt auto-start immediately
    startChiptuneLoop();

    // If blocked by browser autoplay policy, resume on first user interaction
    const handleFirstInteraction = () => {
      if (isPlayingRef.current) {
        if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
          void audioCtxRef.current.resume();
        }
      } else {
        startChiptuneLoop();
      }
      window.removeEventListener("pointerdown", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
    };

    window.addEventListener("pointerdown", handleFirstInteraction);
    window.addEventListener("keydown", handleFirstInteraction);
    window.addEventListener("touchstart", handleFirstInteraction);

    return () => {
      stopChiptune();
      window.removeEventListener("pointerdown", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, [startChiptuneLoop, stopChiptune]);

  return (
    <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-50 flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant={isPlaying ? "default" : "outline"}
        onClick={toggleMusic}
        className="flex items-center gap-2 text-[9px] sm:text-[10px] retro py-1.5 sm:py-2 px-2.5 sm:px-3 shadow-lg transition-all active:scale-95"
        title={isPlaying ? "Mutar música de fundo" : "Tocar música 8-Bit"}
      >
        {isPlaying ? (
          <>
            <Volume2 className="size-3.5 animate-bounce text-yellow-400" />
            <span className="hidden sm:inline">8-BIT BGM: ON</span>
            <span className="sm:hidden">ON</span>
          </>
        ) : (
          <>
            <VolumeX className="size-3.5 text-muted-foreground" />
            <span className="hidden sm:inline">8-BIT BGM: MUTADO</span>
            <span className="sm:hidden">OFF</span>
          </>
        )}
      </Button>
    </div>
  );
}
