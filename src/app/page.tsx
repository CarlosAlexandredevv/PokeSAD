import Image from "next/image";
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
    <main className="relative flex flex-1 items-center justify-center min-h-screen p-4 sm:p-8 bg-pokemon-pattern overflow-hidden">
      {/* Decorative background pixel Pokéballs */}
      <div className="absolute top-10 left-10 opacity-15 pointer-events-none hidden md:block select-none animate-pulse">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={96}
          height={96}
          className="pixelated size-24 -rotate-12"
        />
      </div>
      <div className="absolute bottom-12 right-12 opacity-15 pointer-events-none hidden md:block select-none animate-pulse delay-500">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={120}
          height={120}
          className="pixelated size-30 rotate-12"
        />
      </div>
      <div className="absolute top-1/4 right-16 opacity-10 pointer-events-none hidden lg:block select-none">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={64}
          height={64}
          className="pixelated size-16"
        />
      </div>

      {/* Main 8bit Card Container */}
      <div className="relative z-10 w-full max-w-md">
        <Card className="w-full shadow-2xl backdrop-blur-[2px]">
          <CardHeader className="flex flex-col items-center gap-3 text-center pt-8 pb-3">
            <div className="flex items-center gap-2">
              <Image
                src="/pokeball-pixel.svg"
                alt="PokeSAD Icon"
                width={20}
                height={20}
                className="pixelated size-5"
              />
              <Badge variant="outline" className="text-[10px] tracking-widest uppercase">
                PETPROJECT • SAD
              </Badge>
            </div>
            <CardTitle className="text-xl sm:text-2xl tracking-wider text-foreground">
              PokeSAD
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground leading-relaxed max-w-xs">
              Sistema de Apoio à Decisão para montagem e recomendação de times Pokémon.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-6 pt-4 pb-8">
            <GoogleSignIn />
          </CardContent>
        </Card>

        {/* Retro Sub-Footer Tag */}
        <p className="text-center text-[10px] text-muted-foreground/60 retro mt-6 tracking-wide">
          PRESS START • GERAÇÕES 1 A 3
        </p>
      </div>
    </main>
  );
}
