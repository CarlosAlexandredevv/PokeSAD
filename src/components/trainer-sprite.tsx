import type { CSSProperties } from "react";
import type { TrainerDefinition } from "@/features/trainers/trainers";
import { trainerSpriteUrl } from "@/features/trainers/trainers";

type TrainerSpriteProps = {
  trainer: TrainerDefinition;
  className?: string;
  scale?: number;
};

export function TrainerSprite({ trainer, className, scale = 1 }: TrainerSpriteProps) {
  const sheetWidth = trainer.frameWidth * trainer.frames;
  const displayWidth = trainer.frameWidth * scale;
  const displayHeight = trainer.frameHeight * scale;
  const sheetDisplayWidth = sheetWidth * scale;

  return (
    <span
      role="img"
      aria-label={trainer.name}
      className={`inline-block bg-no-repeat bg-center [image-rendering:pixelated] shrink-0 ${
        trainer.frames > 1 ? "animate-trainer-idle" : ""
      } ${className ?? ""}`}
      style={
        {
          width: `${displayWidth}px`,
          height: `${displayHeight}px`,
          backgroundImage: `url(${trainerSpriteUrl(trainer.id)})`,
          backgroundSize: `${sheetDisplayWidth}px ${displayHeight}px`,
          "--trainer-shift": `-${sheetDisplayWidth - displayWidth}px`,
        } as CSSProperties
      }
    />
  );
}
