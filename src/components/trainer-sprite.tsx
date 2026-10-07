import type { CSSProperties } from "react";
import type { TrainerDefinition } from "@/lib/trainers";
import { trainerSpriteUrl } from "@/lib/trainers";

const DISPLAY_SCALE = 1;

type TrainerSpriteProps = {
  trainer: TrainerDefinition;
  className?: string;
};

export function TrainerSprite({ trainer, className }: TrainerSpriteProps) {
  const sheetWidth = trainer.frameWidth * trainer.frames;
  const displayWidth = trainer.frameWidth * DISPLAY_SCALE;
  const displayHeight = trainer.frameHeight * DISPLAY_SCALE;
  const sheetDisplayWidth = sheetWidth * DISPLAY_SCALE;

  return (
    <span
      role="img"
      aria-label={trainer.name}
      className={`inline-block bg-no-repeat [image-rendering:pixelated] ${trainer.frames > 1 ? "animate-trainer-idle" : ""} ${className ?? ""}`}
      style={
        {
          width: displayWidth,
          height: displayHeight,
          backgroundImage: `url(${trainerSpriteUrl(trainer.id)})`,
          backgroundSize: `${sheetDisplayWidth}px ${displayHeight}px`,
          "--trainer-shift": `-${sheetDisplayWidth - displayWidth}px`,
        } as CSSProperties
      }
    />
  );
}
