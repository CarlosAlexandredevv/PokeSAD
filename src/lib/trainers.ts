export type TrainerId =
  | "red-gen3"
  | "blue-gen3"
  | "leaf-gen3"
  | "ethan-gen2"
  | "lyra"
  | "brendan-gen3"
  | "may-gen3"
  | "lucas-gen4pt"
  | "dawn-gen4pt"
  | "cynthia-gen4"
  | "n"
  | "leon";

export type TrainerDefinition = {
  id: TrainerId;
  name: string;
  frames: number;
  frameWidth: number;
  frameHeight: number;
};

const SPRITE = { frames: 1, frameWidth: 80, frameHeight: 80 };

export const TRAINERS: readonly TrainerDefinition[] = [
  { id: "red-gen3", name: "Red", ...SPRITE },
  { id: "blue-gen3", name: "Blue", ...SPRITE },
  { id: "leaf-gen3", name: "Leaf", ...SPRITE },
  { id: "ethan-gen2", name: "Ethan", ...SPRITE },
  { id: "lyra", name: "Lyra", ...SPRITE },
  { id: "brendan-gen3", name: "Brendan", ...SPRITE },
  { id: "may-gen3", name: "May", ...SPRITE },
  { id: "lucas-gen4pt", name: "Lucas", ...SPRITE },
  { id: "dawn-gen4pt", name: "Dawn", ...SPRITE },
  { id: "cynthia-gen4", name: "Cynthia", ...SPRITE },
  { id: "n", name: "N", ...SPRITE },
  { id: "leon", name: "Leon", ...SPRITE },
];

const trainerById = new Map(TRAINERS.map((t) => [t.id, t]));

export function isTrainerId(value: string): value is TrainerId {
  return trainerById.has(value as TrainerId);
}

export function isReplaceableTrainer(current: string | null | undefined): boolean {
  return !current || !isTrainerId(current);
}

export function getTrainer(id: string): TrainerDefinition | undefined {
  return isTrainerId(id) ? trainerById.get(id) : undefined;
}

export function trainerSpriteUrl(id: TrainerId): string {
  return `/trainers/${id}.png`;
}
