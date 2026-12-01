import type { PokemonType } from "@/features/engine/typeChart";

export type BattleMove = {
  id: string;
  name: string;
  type: PokemonType;
  power: number;
  accuracy: number;
  priority?: number;
  category: "physical" | "special";
  description: string;
};

export type BattlePokemon = {
  id: number;
  name: string;
  types: string[];
  bst: number;
  sprite: string;
  spriteArtwork?: string;
  currentHp: number;
  maxHp: number;
  fainted: boolean;
  moves: BattleMove[];
};

export type BattleSide = {
  userId: string;
  trainerId: string;
  trainerName: string;
  team: BattlePokemon[];
  activeIndex: number;
};

export type BattleAction =
  | { type: "attack"; moveIndex: number }
  | { type: "switch"; switchIndex: number }
  | { type: "forfeit" };

export type BattleLogEntry = {
  id: string;
  turn: number;
  text: string;
  tone?: "normal" | "super" | "resisted" | "immune" | "critical" | "faint" | "switch";
};

export type BattleState = {
  roomId: string;
  status: "waiting" | "active" | "finished";
  host: BattleSide;
  guest: BattleSide;
  winnerUserId?: string;
  turn: number;
  logs: BattleLogEntry[];
};
