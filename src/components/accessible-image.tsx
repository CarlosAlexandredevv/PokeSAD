"use client";

import NextImage, { type ImageProps } from "next/image";
import { useAccessibility } from "@/components/accessibility-provider";
import { staticPokemonSprite } from "@/lib/accessibility";

export default function AccessibleImage({ src, ...props }: ImageProps) {
  const { motionReduced } = useAccessibility();
  return <NextImage {...props} src={motionReduced && typeof src === "string" ? staticPokemonSprite(src) : src} />;
}
