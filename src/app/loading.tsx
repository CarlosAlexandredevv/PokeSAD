import { ArenaSkeleton } from "@/components/loading-skeletons";

export default function Loading() {
  return (
    <main className="relative flex min-h-screen flex-1 flex-col overflow-y-auto bg-pokemon-pattern px-3 pt-2 pb-2 sm:px-6 sm:pt-3 sm:pb-3">
      <div className="relative z-10 min-h-0 flex-1">
        <ArenaSkeleton />
      </div>
    </main>
  );
}
