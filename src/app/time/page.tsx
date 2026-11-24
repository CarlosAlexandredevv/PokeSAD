import type { Metadata } from "next";
import { SharedTeamView } from "@/components/shared-team-view";
import { getPokemonById } from "@/features/pokemon/pool";
import { searchParamsToQuery } from "@/features/share/link";
import { parseTeamShare } from "@/features/share/team-link";

function knownPokemon(id: number): boolean {
  return getPokemonById(id) !== undefined;
}

function capitalize(name: string): string {
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : name;
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/time">): Promise<Metadata> {
  const query = searchParamsToQuery(await searchParams);
  const parsed = parseTeamShare(query, knownPokemon);

  if (!parsed.present) {
    return {
      title: "Time Compartilhado · PokeSAD",
      description: "Visualize e importe times Pokémon compartilhados no PokeSAD.",
    };
  }

  const names = parsed.pokemonIds
    .map((id) => getPokemonById(id)?.name)
    .filter((name): name is string => Boolean(name))
    .map(capitalize)
    .join(", ");

  const title = parsed.name
    ? `${parsed.name} · Time PokeSAD`
    : "Time Compartilhado · PokeSAD";

  return {
    title,
    description: `Time com ${parsed.pokemonIds.length}/6 Pokémon: ${names}. Veja cobertura de tipos e abra na arena do PokeSAD.`,
  };
}

export default async function SharedTeamPage({ searchParams }: PageProps<"/time">) {
  const shareQuery = searchParamsToQuery(await searchParams);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="v3-scene-grid relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-clip overflow-y-auto"
    >
      <div className="relative z-10 flex h-full min-h-0 flex-1 flex-col">
        <SharedTeamView shareQuery={shareQuery} />
      </div>
    </main>
  );
}
