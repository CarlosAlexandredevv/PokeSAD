import { type VariantProps, cva } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ButtonHTMLAttributes, Ref } from "react";

import { Button as ShadcnButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { playRetroSelectSound } from "@/features/audio/sound-effects";

export type V3ButtonTone = "cream" | "gold" | "blue" | "red" | "green" | "night";

const V3_TONE_CLASSES: Record<V3ButtonTone, string> = {
  cream:
    "bg-v3-cream text-v3-ink v3-bevel-cream hover:bg-v3-cream-2",
  gold:
    "bg-v3-gold text-v3-ink v3-bevel-gold hover:brightness-105",
  blue:
    "bg-v3-blue text-white v3-bevel-blue hover:brightness-110",
  red:
    "bg-v3-red text-white v3-bevel-red hover:brightness-110",
  green:
    "bg-v3-green text-white v3-bevel-green hover:brightness-110",
  night:
    "bg-v3-night-2 text-v3-cream v3-bevel-night hover:bg-v3-night",
};

export const buttonVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
    variant: {
      default: "bg-foreground",
      destructive: "bg-foreground",
      outline: "bg-foreground",
      secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
      ghost: "hover:bg-accent hover:text-accent-foreground",
      link: "text-primary underline-offset-4 hover:underline",
    },
    size: {
      default: "",
      sm: "",
      lg: "",
      icon: "",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export interface BitButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
  /** Ativa o estilo estrutural 8-bit v3 (moldura 4px, bisel interno e Pixelify Sans). */
  v3Tone?: V3ButtonTone;
  /** Exibe o cursor ▶ antes do conteúdo no modo v3. */
  cursor?: boolean;
}

interface ButtonDecorationsProps {
  size: BitButtonProps["size"];
  variant: BitButtonProps["variant"];
}

function ButtonDecorations({ size, variant }: ButtonDecorationsProps) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none contents"
      data-slot="button-decorations"
    >
      {variant !== "ghost" && variant !== "link" && size !== "icon" && (
        <>
          {/* Pixelated border */}
          <span className="absolute -top-1.5 left-1.5 h-1.5 w-1/2 bg-foreground dark:bg-ring" />
          <span className="absolute -top-1.5 right-1.5 h-1.5 w-1/2 bg-foreground dark:bg-ring" />
          <span className="absolute -bottom-1.5 left-1.5 h-1.5 w-1/2 bg-foreground dark:bg-ring" />
          <span className="absolute -bottom-1.5 right-1.5 h-1.5 w-1/2 bg-foreground dark:bg-ring" />
          <span className="absolute top-0 left-0 size-1.5 bg-foreground dark:bg-ring" />
          <span className="absolute top-0 right-0 size-1.5 bg-foreground dark:bg-ring" />
          <span className="absolute bottom-0 left-0 size-1.5 bg-foreground dark:bg-ring" />
          <span className="absolute right-0 bottom-0 size-1.5 bg-foreground dark:bg-ring" />
          <span className="absolute top-1.5 -left-1.5 h-[calc(100%-12px)] w-1.5 bg-foreground dark:bg-ring" />
          <span className="absolute top-1.5 -right-1.5 h-[calc(100%-12px)] w-1.5 bg-foreground dark:bg-ring" />
          {variant !== "outline" && (
            <>
              {/* Top shadow */}
              <span className="absolute top-0 left-0 h-1.5 w-full bg-foreground/20" />
              <span className="absolute top-1.5 left-0 h-1.5 w-3 bg-foreground/20" />

              {/* Bottom shadow */}
              <span className="absolute bottom-0 left-0 h-1.5 w-full bg-foreground/20" />
              <span className="absolute right-0 bottom-1.5 h-1.5 w-3 bg-foreground/20" />
            </>
          )}
        </>
      )}

      {size === "icon" && (
        <>
          <span className="absolute top-0 left-0 h-[5px] w-full bg-foreground md:h-1.5 dark:bg-ring" />
          <span className="absolute bottom-0 h-[5px] w-full bg-foreground md:h-1.5 dark:bg-ring" />
          <span className="absolute top-1 -left-1 h-1/2 w-[5px] bg-foreground md:w-1.5 dark:bg-ring" />
          <span className="absolute bottom-1 -left-1 h-1/2 w-[5px] bg-foreground md:w-1.5 dark:bg-ring" />
          <span className="absolute top-1 -right-1 h-1/2 w-[5px] bg-foreground md:w-1.5 dark:bg-ring" />
          <span className="absolute -right-1 bottom-1 h-1/2 w-[5px] bg-foreground md:w-1.5 dark:bg-ring" />
        </>
      )}
    </span>
  );
}

function Button({
  asChild = false,
  children,
  className,
  font,
  size,
  variant,
  v3Tone,
  cursor = false,
  onClick,
  ...props
}: BitButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    playRetroSelectSound();
    onClick?.(e);
  };

  if (v3Tone) {
    return (
      <button
        type="button"
        data-slot="v3-button"
        data-tone={v3Tone}
        onClick={handleClick}
        className={cn(
          "v3-font-pixel inline-flex max-w-full cursor-pointer items-center justify-center gap-2 rounded-none border-4 border-v3-ink px-3.5 py-2 text-center text-[0.9375rem] leading-snug font-bold tracking-[0.06em] uppercase whitespace-normal [overflow-wrap:anywhere] transition-transform active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:tracking-[0.08em]",
          size === "sm" && "px-2.5 py-1.5 text-[0.8125rem] sm:px-3",
          size === "lg" && "px-4 py-2.5 text-[min(1rem,5.4vw)] sm:px-5 sm:py-3 sm:text-[1rem]",
          size === "icon" && "size-10 p-0",
          V3_TONE_CLASSES[v3Tone],
          className,
        )}
        {...props}
      >
        {cursor && <span aria-hidden="true">▶</span>}
        {children}
      </button>
    );
  }

  const decorations = <ButtonDecorations size={size} variant={variant} />;

  return (
    <ShadcnButton
      {...props}
      onClick={handleClick}
      className={cn(
        "rounded-none active:translate-y-1 transition-transform relative inline-flex items-center justify-center gap-1.5 border-none",
        size === "icon" && "mx-1 my-0",
        font !== "normal" && "retro",
        className
      )}
      size={size}
      variant={variant}
    >
      {asChild ? <Slot.Slottable>{children}</Slot.Slottable> : children}
      {decorations}
    </ShadcnButton>
  );
}

export { Button };
