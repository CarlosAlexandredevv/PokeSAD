import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

function TeamPanelSkeleton({ tone }: { tone: "ally" | "opponent" }) {
  const headerTone = tone === "ally" ? "bg-v3-blue" : "bg-v3-red";

  return (
    <div className="border-4 border-v3-ink bg-v3-cream shadow-none">
      <div className={`flex items-center justify-between border-b-4 border-v3-ink px-4 py-2.5 ${headerTone}`}>
        <Skeleton className="h-4 w-32 bg-white/30" />
        <Skeleton className="h-4 w-10 bg-white/30" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-32 w-full bg-v3-cream-2" />
        ))}
      </div>
    </div>
  );
}

export function ArenaSkeleton() {
  return (
    <LoadingStatus
      label="Carregando dados do treinador"
      className="mx-auto flex w-full min-w-0 max-w-[82rem] flex-col gap-4 py-2"
    >
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="hidden w-[15.5rem] shrink-0 flex-col gap-4 lg:flex">
          <div className="border-4 border-v3-ink bg-v3-cream p-3.5">
            <div className="flex items-center gap-3">
              <Skeleton className="size-16 bg-v3-cream-2" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-24 bg-v3-cream-2" />
                <Skeleton className="h-4 w-16 bg-v3-cream-2" />
              </div>
            </div>
          </div>
          <div className="border-4 border-v3-ink bg-v3-night-2 p-3.5">
            <Skeleton className="mb-3 h-4 w-16 bg-v3-night" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-8 w-full bg-v3-night" />
              <Skeleton className="h-8 w-full bg-v3-night" />
              <Skeleton className="h-8 w-full bg-v3-night" />
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-3 w-40 bg-v3-night-2" />
              <Skeleton className="h-6 w-72 max-w-full bg-v3-night-2" />
            </div>
            <Skeleton className="h-10 w-72 max-w-full bg-v3-night-2" />
          </div>
          <TeamPanelSkeleton tone="opponent" />
          <TeamPanelSkeleton tone="ally" />
        </div>
      </div>
    </LoadingStatus>
  );
}

export function SavedTeamsGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <LoadingStatus label="Acessando os times salvos" className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex flex-col border-4 border-v3-ink bg-white p-3.5">
          <Skeleton className="mb-2 h-4 w-2/3 bg-v3-cream-2" />
          <Skeleton className="mb-3 h-3 w-1/2 bg-v3-cream-2" />
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: 6 }, (_, slot) => (
              <Skeleton key={slot} className="h-11 bg-v3-cream-2" />
            ))}
          </div>
          <Skeleton className="mt-3 h-9 w-full bg-v3-cream-2" />
        </div>
      ))}
    </LoadingStatus>
  );
}

export function SavedTeamsListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <LoadingStatus label="Carregando times" className="flex flex-col gap-2">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="border-2 border-v3-ink bg-white p-2.5">
          <Skeleton className="mb-2 h-3 w-32 bg-v3-cream-2" />
          <div className="flex gap-1">
            {Array.from({ length: 6 }, (_, slot) => (
              <Skeleton key={slot} className="size-6 bg-v3-cream-2" />
            ))}
          </div>
          <div className="mt-2 flex gap-1">
            <Skeleton className="h-7 w-16 bg-v3-cream-2" />
            <Skeleton className="h-7 w-16 bg-v3-cream-2" />
          </div>
        </div>
      ))}
    </LoadingStatus>
  );
}

export function FullTeamSkeleton() {
  return (
    <LoadingStatus label="Montando a proposta de time" className="border-4 border-v3-ink bg-v3-cream">
      <div className="border-b-4 border-v3-ink bg-v3-green px-4 py-2.5">
        <Skeleton className="h-5 w-48 max-w-full bg-white/30" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 p-3.5 sm:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-28 bg-v3-cream-2" />
        ))}
      </div>
    </LoadingStatus>
  );
}

export function RankingSkeleton({ count = 5 }: { count?: number }) {
  return (
    <LoadingStatus label="Calculando recomendações" className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="border-4 border-v3-ink bg-v3-cream p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="size-10 shrink-0 bg-v3-cream-2" />
            <Skeleton className="size-16 shrink-0 bg-v3-cream-2" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-36 max-w-full bg-v3-cream-2" />
              <Skeleton className="h-4 w-28 bg-v3-cream-2" />
            </div>
            <Skeleton className="h-10 w-24 bg-v3-cream-2" />
          </div>
          {index === 0 && (
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3">
              {Array.from({ length: 4 }, (_, bar) => (
                <Skeleton key={bar} className="h-5 w-full bg-v3-cream-2" />
              ))}
            </div>
          )}
        </div>
      ))}
    </LoadingStatus>
  );
}
