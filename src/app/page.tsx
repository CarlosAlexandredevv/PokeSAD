import { Suspense } from "react";
import { cookies } from "next/headers";
import { PokeSadApp } from "@/components/pokesad-app";
import { RetroBgmPlayer } from "@/components/retro-bgm-player";
import {
  BGM_COOKIE,
  BGM_VOL_COOKIE,
  SFX_COOKIE,
  SFX_VOL_COOKIE,
  parseSoundVolume,
} from "@/features/audio/sound-effects";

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

  const configSlot = (
    <Suspense
      fallback={
        <RetroBgmPlayer
          sfxOn={false}
          bgmOn={false}
          sfxVolume={100}
          bgmVolume={100}
        />
      }
    >
      <SoundHud />
    </Suspense>
  );

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="v3-scene-grid relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-clip overflow-y-auto"
    >
      <div className="relative z-10 flex h-full min-h-0 flex-1 flex-col">
        <PokeSadApp shareQuery={shareQuery} configSlot={configSlot} />
      </div>
    </main>
  );
}
