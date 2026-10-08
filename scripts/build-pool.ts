import fs from "node:fs/promises";
import path from "node:path";

type PokeApiPokemon = {
  id: number;
  name: string;
  types: { type: { name: string } }[];
  stats: { base_stat: number; stat: { name: string } }[];
  sprites: {
    front_default: string | null;
    other?: {
      showdown?: { front_default: string | null };
      "official-artwork"?: { front_default: string | null };
    };
  };
};

export type PoolPokemon = {
  id: number;
  name: string;
  types: string[];
  bst: number;
  sprite: string;
  spriteArtwork?: string;
};

async function buildPool() {
  console.log("Fetching Gen 1-3 Pokemon pool (1 to 386)...");
  const pool: PoolPokemon[] = [];
  const limit = 386;
  const batchSize = 25;

  for (let i = 1; i <= limit; i += batchSize) {
    const end = Math.min(i + batchSize - 1, limit);
    const promises: Promise<PoolPokemon | null>[] = [];

    for (let id = i; id <= end; id++) {
      promises.push(
        fetch(`https://pokeapi.co/api/v2/pokemon/${id}`)
          .then((res) => {
            if (!res.ok) throw new Error(`Failed to fetch #${id}`);
            return res.json() as Promise<PokeApiPokemon>;
          })
          .then((data) => {
            const types = data.types.map((t) => t.type.name);
            const bst = data.stats.reduce((acc, s) => acc + s.base_stat, 0);
            const sprite =
              data.sprites.other?.showdown?.front_default ||
              data.sprites.other?.["official-artwork"]?.front_default ||
              data.sprites.front_default ||
              `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
            const spriteArtwork =
              data.sprites.other?.["official-artwork"]?.front_default ||
              data.sprites.front_default ||
              sprite;

            return {
              id: data.id,
              name: data.name,
              types,
              bst,
              sprite,
              spriteArtwork,
            };
          })
          .catch((err) => {
            console.error(`Error fetching #${id}:`, err);
            return null;
          })
      );
    }

    const results = await Promise.all(promises);
    for (const r of results) {
      if (r) pool.push(r);
    }
    console.log(`Fetched ${pool.length}/${limit} Pokemon...`);
  }

  const outDir = path.join(process.cwd(), "data");
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(
    path.join(outDir, "pool.json"),
    JSON.stringify(pool, null, 2),
    "utf-8"
  );
  console.log(`Successfully saved ${pool.length} Pokemon to data/pool.json!`);
}

buildPool().catch((e) => {
  console.error(e);
  process.exit(1);
});
