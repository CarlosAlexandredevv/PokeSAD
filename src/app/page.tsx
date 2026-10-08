import Image from "next/image";
import { DancingPokemon } from "@/components/dancing-pokemon";
import { RetroBgmPlayer } from "@/components/retro-bgm-player";
import { GoogleSignIn } from "@/components/google-sign-in";
import { Badge } from "@/components/ui/8bit/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";

export default function Home() {
  return (
    <main className="relative flex flex-1 items-center justify-center min-h-screen px-4 py-8 sm:p-8 bg-pokemon-pattern overflow-hidden">
      {/* 8-bit Retro Music Player (HUD) */}
      <RetroBgmPlayer />
      {/* Background pixel Pokéballs - visible on mobile and desktop */}
      <div className="absolute top-4 left-4 sm:top-10 sm:left-10 opacity-20 pointer-events-none select-none animate-pulse">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={64}
          height={64}
          className="pixelated size-12 sm:size-20 -rotate-12"
        />
      </div>
      <div className="absolute bottom-6 right-4 sm:bottom-12 sm:right-12 opacity-20 pointer-events-none select-none animate-pulse delay-500">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={80}
          height={80}
          className="pixelated size-14 sm:size-24 rotate-12"
        />
      </div>
      <div className="absolute top-8 right-6 sm:top-1/4 sm:right-16 opacity-15 pointer-events-none select-none">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={48}
          height={48}
          className="pixelated size-8 sm:size-14 -rotate-45"
        />
      </div>
      <div className="absolute bottom-8 left-6 sm:bottom-1/3 sm:left-16 opacity-15 pointer-events-none select-none">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={48}
          height={48}
          className="pixelated size-8 sm:size-14 rotate-45"
        />
      </div>

      {/* Main 8bit Card Container */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center">
        {/* Animated Dancing Pokemon Mascot */}
        <div className="mb-2 sm:mb-3">
          <DancingPokemon />
        </div>

        <Card className="w-full shadow-2xl backdrop-blur-[2px]">
          <CardHeader className="flex flex-col items-center gap-2.5 text-center pt-6 pb-2 sm:pt-8 sm:pb-3 px-4">
            <div className="flex items-center gap-2">
              <Image
                src="/pokeball-pixel.svg"
                alt="PokeSAD Icon"
                width={20}
                height={20}
                className="pixelated size-4 sm:size-5"
              />
              <Badge variant="outline" className="text-[9px] sm:text-[10px] tracking-widest uppercase py-0.5">
                PETPROJECT • SAD
              </Badge>
            </div>
            <CardTitle className="text-lg sm:text-2xl tracking-wider text-foreground">
              PokeSAD
            </CardTitle>
            <CardDescription className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed max-w-xs">
              Sistema de Apoio à Decisão para montagem e recomendação de times Pokémon.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-5 pt-3 pb-6 sm:pt-4 sm:pb-8 px-4">
            <GoogleSignIn />
          </CardContent>
        </Card>

        {/* Retro Sub-Footer Tag */}
        <p className="text-center text-[9px] sm:text-[10px] text-muted-foreground/70 retro mt-5 tracking-wide">
          PRESS START • GERAÇÕES 1 A 3
        </p>
      </div>
    </main>
  );
}
