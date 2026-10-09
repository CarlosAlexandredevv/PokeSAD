export type PokemonType =
  | "normal"
  | "fire"
  | "water"
  | "electric"
  | "grass"
  | "ice"
  | "fighting"
  | "poison"
  | "ground"
  | "flying"
  | "psychic"
  | "bug"
  | "rock"
  | "ghost"
  | "dragon"
  | "dark"
  | "steel"
  | "fairy";

export const TYPE_COLORS: Record<string, { bg: string; text: string; border: string; label: string }> = {
  normal: { bg: "bg-stone-500", text: "text-white", border: "border-stone-700", label: "Normal" },
  fire: { bg: "bg-orange-600", text: "text-white", border: "border-orange-800", label: "Fogo" },
  water: { bg: "bg-blue-600", text: "text-white", border: "border-blue-800", label: "Água" },
  electric: { bg: "bg-yellow-500", text: "text-zinc-950", border: "border-yellow-700", label: "Elétrico" },
  grass: { bg: "bg-emerald-600", text: "text-white", border: "border-emerald-800", label: "Planta" },
  ice: { bg: "bg-cyan-500", text: "text-zinc-950", border: "border-cyan-700", label: "Gelo" },
  fighting: { bg: "bg-red-700", text: "text-white", border: "border-red-900", label: "Lutador" },
  poison: { bg: "bg-purple-600", text: "text-white", border: "border-purple-800", label: "Venenoso" },
  ground: { bg: "bg-amber-600", text: "text-white", border: "border-amber-800", label: "Terra" },
  flying: { bg: "bg-indigo-500", text: "text-white", border: "border-indigo-700", label: "Voador" },
  psychic: { bg: "bg-pink-600", text: "text-white", border: "border-pink-800", label: "Psíquico" },
  bug: { bg: "bg-lime-600", text: "text-zinc-950", border: "border-lime-800", label: "Inseto" },
  rock: { bg: "bg-stone-600", text: "text-white", border: "border-stone-800", label: "Pedra" },
  ghost: { bg: "bg-violet-800", text: "text-white", border: "border-violet-950", label: "Fantasma" },
  dragon: { bg: "bg-indigo-700", text: "text-white", border: "border-indigo-900", label: "Dragão" },
  dark: { bg: "bg-zinc-800", text: "text-white", border: "border-zinc-950", label: "Sombrio" },
  steel: { bg: "bg-slate-500", text: "text-white", border: "border-slate-700", label: "Aço" },
  fairy: { bg: "bg-rose-400", text: "text-zinc-950", border: "border-rose-600", label: "Fada" },
};
