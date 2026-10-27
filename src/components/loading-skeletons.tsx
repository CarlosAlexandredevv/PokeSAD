import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";

function TeamPanelSkeleton({ tone }: { tone: "ally" | "opponent" }) {
  const border = tone === "ally" ? "border-blue-600" : "border-red-600";

  return (
    <div className={`border-4 ${border} bg-card p-3 shadow-xl`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="aspect-square w-full" />
        ))}
      </div>
    </div>
  );
}

export function ArenaSkeleton() {
  return (
    <LoadingStatus
      label="Carregando dados do treinador"
      className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-3 px-0 pt-2 pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:gap-4 sm:px-3 sm:pt-3 sm:pb-6"
    >
      <header className="flex items-center justify-between gap-2 border-4 border-foreground bg-card p-2 shadow-xl sm:p-3">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Skeleton className="size-11 border-2 border-foreground sm:size-14" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-2 w-40" />
          </div>
        </div>
        <Skeleton className="h-8 w-16" />
      </header>

      <div className="flex flex-col items-center gap-2">
        <Skeleton className="h-6 w-48 max-w-full" />
        <Skeleton className="h-5 w-72 max-w-full" />
        <Skeleton className="mt-1 h-8 w-80 max-w-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TeamPanelSkeleton tone="ally" />
        <TeamPanelSkeleton tone="opponent" />
      </div>
    </LoadingStatus>
  );
}

export function SavedTeamsGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <LoadingStatus label="Acessando os times salvos" className="grid grid-cols-1 gap-3 md:grid-cols-2 sm:gap-4">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex flex-col border-4 border-foreground/40 bg-card p-3">
          <Skeleton className="mb-2 h-3 w-2/3" />
          <Skeleton className="mb-3 h-2 w-1/2" />
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: 6 }, (_, slot) => (
              <Skeleton key={slot} className="h-11" />
            ))}
          </div>
          <Skeleton className="mt-3 h-8 w-full" />
        </div>
      ))}
    </LoadingStatus>
  );
}

export function SavedTeamsListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <LoadingStatus label="Carregando times" className="flex flex-col gap-2">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="border-2 border-foreground/40 p-2">
          <Skeleton className="mb-2 h-3 w-32" />
          <div className="flex gap-1">
            {Array.from({ length: 6 }, (_, slot) => (
              <Skeleton key={slot} className="size-6" />
            ))}
          </div>
          <div className="mt-2 flex gap-1">
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-7 w-16" />
          </div>
        </div>
      ))}
    </LoadingStatus>
  );
}

export function FullTeamSkeleton() {
  return (
    <LoadingStatus label="Montando a proposta de time" className="border-4 border-emerald-600 bg-card p-3 shadow-xl sm:p-4">
      <Skeleton className="mb-3 h-4 w-56 max-w-full" />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
    </LoadingStatus>
  );
}

export function RankingSkeleton({ count = 5 }: { count?: number }) {
  return (
    <LoadingStatus label="Calculando recomendações" className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="border-4 border-foreground bg-card p-3 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="size-9 shrink-0" />
            <Skeleton className="size-16 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-32 max-w-full" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-8 w-16" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, bar) => (
              <Skeleton key={bar} className="h-8" />
            ))}
          </div>
          <Skeleton className="mt-3 h-16 w-full" />
        </div>
      ))}
    </LoadingStatus>
  );
}
