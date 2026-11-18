"use client";

import { useState } from "react";
import Image from "@/components/accessible-image";
import { playRetroHopSound } from "@/features/audio/sound-effects";

const DANCING_POKEMON = [
  {
    id: 25,
    name: "Pikachu",
    url: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/25.gif",
    quote: "Pika-pika!",
  },
  {
    id: 272,
    name: "Ludicolo",
    url: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/272.gif",
    quote: "Dançando no ritmo!",
  },
  {
    id: 94,
    name: "Gengar",
    url: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/94.gif",
    quote: "Hehehe!",
  },
  {
    id: 54,
    name: "Psyduck",
    url: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/54.gif",
    quote: "Psy... duck?",
  },
  {
    id: 7,
    name: "Squirtle",
    url: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/7.gif",
    quote: "Squirtle Squad!",
  },
];

export function DancingPokemon({ variant = "retro" }: { variant?: "retro" | "arena" } = {}) {
  const [index, setIndex] = useState(0);
  const current = DANCING_POKEMON[index];

  function nextPokemon() {
    playRetroHopSound();
    setIndex((prev) => (prev + 1) % DANCING_POKEMON.length);
  }

  if (variant === "arena") {
    return (
      <button
        type="button"
        onClick={nextPokemon}
        title="Clique para trocar o Pokémon dançante!"
        aria-label={`${current.name} dizendo ${current.quote}. Clique para trocar.`}
        className="group inline-flex cursor-pointer items-center gap-3.5 select-none transition-transform hover:scale-[1.02] active:scale-[0.98]"
      >
        <span className="flex size-16 items-center justify-center border-[3px] border-[#1A1F36] bg-[#FFC93C] p-1.5 shadow-[3px_3px_0_#1A1F36] dark:border-foreground dark:shadow-[3px_3px_0_rgba(0,0,0,0.6)]">
          <Image
            key={current.id}
            src={current.url}
            alt={current.name}
            width={56}
            height={56}
            unoptimized
            className="pixelated size-12 object-contain drop-shadow"
          />
        </span>
        <span className="relative border-2 border-[#1A1F36] bg-[#1A1F36] px-3.5 py-2 text-[0.5625rem] font-bold text-white retro shadow-[3px_3px_0_rgba(0,0,0,0.25)] dark:border-foreground dark:bg-foreground dark:text-background">
          <span
            aria-hidden="true"
            className="absolute top-1/2 -left-1.5 size-2.5 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-[#1A1F36] bg-[#1A1F36] dark:border-foreground dark:bg-foreground"
          />
          <span className="relative z-10">{current.quote}</span>
        </span>
      </button>
    );
  }

  return (
    <div
      onClick={nextPokemon}
      role="button"
      tabIndex={0}
      title="Clique para trocar o Pokémon dançante!"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); nextPokemon(); }
      }}
      className="group relative flex flex-col items-center cursor-pointer select-none transition-transform hover:scale-105 active:scale-95"
    >
      {/* Speech bubble */}
      <div className="relative mb-2 px-2.5 py-1 bg-foreground text-background text-[0.5625rem] retro border-2 border-foreground rounded-none shadow-md">
        <span>{current.quote}</span>
        {/* Pixel arrow pointing down */}
        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-foreground" />
      </div>

      {/* Pokemon Animated Sprite */}
      <div className="relative size-18 sm:size-20 flex items-center justify-center">
        {/* Battle ground base / shadow */}
        <div className="absolute -bottom-1 w-14 sm:w-16 h-3 bg-foreground/15 rounded-full blur-[1px]" />

        <Image
          key={current.id}
          src={current.url}
          alt={current.name}
          width={72}
          height={72}
          unoptimized
          className="pixelated drop-shadow-md transition-transform duration-200"
        />
      </div>

      <span className="text-[0.5rem] retro text-muted-foreground/80 mt-1 opacity-70 group-hover:opacity-100 transition-opacity">
        [Toque para trocar]
      </span>
    </div>
  );
}
