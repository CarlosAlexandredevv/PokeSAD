import { ArenaSkeleton } from "@/components/loading-skeletons";

export default function Loading() {
  return (
    <main className="relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-clip overflow-y-auto bg-pokemon-pattern px-3 pt-2 pb-2 sm:px-6 sm:pt-3 sm:pb-3">
      <div className="relative z-10 flex h-full min-h-0 flex-1 flex-col">
        <ArenaSkeleton />
      </div>
    </main>
  );
}
