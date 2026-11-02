import { AccessibilityLauncher } from "@/components/accessibility-toolbar";
import { Suspense } from "react";
import Image from "next/image";
import { cookies } from "next/headers";
import { PokeSadApp } from "@/components/pokesad-app";
import { RetroBgmPlayer } from "@/components/retro-bgm-player";
import { BGM_COOKIE, BGM_VOL_COOKIE, SFX_COOKIE, SFX_VOL_COOKIE, parseSoundVolume } from "@/features/audio/sound-effects";

async function SoundHud() {
  const jar = await cookies();
  return (
    <RetroBgmPlayer
      sfxOn={jar.get(SFX_COOKIE)?.value === "1"}
      bgmOn={jar.get(BGM_COOKIE)?.value === "1"}
      sfxVolume={parseSoundVolume(jar.get(SFX_VOL_COOKIE)?.value)}
      bgmVolume={parseSoundVolume(jar.get(BGM_VOL_COOKIE)?.value)}
    />
  );
}

function shareQueryFrom(params: { [key: string]: string | string[] | undefined }) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") search.append(key, value);
    else if (value) for (const item of value) search.append(key, item);
  }
  return search.toString();
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const shareQuery = shareQueryFrom(await searchParams);
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-clip overflow-y-auto bg-pokemon-pattern px-3 pt-2 pb-2 sm:px-6 sm:pt-3 sm:pb-3">
      {/* 8-bit Retro Music Player (HUD) */}
      <div className="relative z-40 mb-2 flex shrink-0 flex-wrap items-start justify-end gap-2">
        <AccessibilityLauncher />
        <Suspense fallback={<RetroBgmPlayer sfxOn={false} bgmOn={false} sfxVolume={100} bgmVolume={100} />}>
          <SoundHud />
        </Suspense>
      </div>

      {/* Background pixel Pokéballs */}
      <div className="decorative-background absolute top-4 left-4 sm:top-10 sm:left-10 opacity-20 pointer-events-none select-none animate-pulse">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={64}
          height={64}
          className="pixelated size-12 sm:size-20 -rotate-12"
        />
      </div>
      <div className="decorative-background absolute bottom-6 right-4 sm:bottom-12 sm:right-12 opacity-20 pointer-events-none select-none animate-pulse delay-500">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={80}
          height={80}
          className="pixelated size-14 sm:size-24 rotate-12"
        />
      </div>
      <div className="decorative-background absolute top-8 right-6 sm:top-1/4 sm:right-16 opacity-15 pointer-events-none select-none">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={48}
          height={48}
          className="pixelated size-8 sm:size-14 -rotate-45"
        />
      </div>
      <div className="decorative-background absolute bottom-8 left-6 sm:bottom-1/3 sm:left-16 opacity-15 pointer-events-none select-none">
        <Image
          src="/pokeball-pixel.svg"
          alt=""
          width={48}
          height={48}
          className="pixelated size-8 sm:size-14 rotate-45"
        />
      </div>

      {/* PokeSAD Application Controller */}
      <div className="relative z-10 flex h-full min-h-0 flex-1 flex-col">
        <PokeSadApp shareQuery={shareQuery} />
      </div>
    </main>
  );
}
