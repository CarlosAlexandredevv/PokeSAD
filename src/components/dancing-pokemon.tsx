"use client";

import Image from "@/components/accessible-image";

export const DANCING_POKEMON = [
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
] as const;

export function DancingPokemon({
  index,
  onCycle,
}: {
  index: number;
  onCycle: () => void;
}) {
  const current = DANCING_POKEMON[index % DANCING_POKEMON.length];

  return (
    <button
      type="button"
      onClick={onCycle}
      title={`Toque no ${current.name} para trocar de mascote`}
      className="group relative flex cursor-pointer flex-col items-center select-none transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-v3-gold"
    >
      {/* Balão de fala 8-bit v3 */}
      <div className="relative mb-2 rounded-none border-2 border-v3-ink bg-v3-cream px-3 py-1 text-v3-ink">
        <span className="v3-font-mono text-[0.8125rem] font-semibold leading-none">
          {current.quote}
        </span>
        <div
          aria-hidden="true"
          className="absolute -bottom-2 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[6px] border-t-[8px] border-x-transparent border-t-v3-cream"
        />
      </div>

      {/* Sprite animado do mascote */}
      <div className="relative flex size-20 items-center justify-center">
        <Image
          key={current.id}
          src={current.url}
          alt={current.name}
          width={76}
          height={76}
          unoptimized
          className="pixelated size-[4.5rem] object-contain"
        />
      </div>
    </button>
  );
}
