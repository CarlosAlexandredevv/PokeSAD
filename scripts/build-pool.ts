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

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson<T>(url: string): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) return (await res.json()) as T;
      lastError = new Error(`HTTP ${res.status} em ${url}`);
      if (res.status !== 429 && res.status < 500) break;
    } catch (err) {
      lastError = err;
    }
    if (attempt < 5) await delay(500 * attempt);
  }
  throw lastError;
}

function toPoolPokemon(data: PokeApiPokemon): PoolPokemon {
  const sprite =
    data.sprites.other?.showdown?.front_default ||
    data.sprites.other?.["official-artwork"]?.front_default ||
    data.sprites.front_default ||
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${data.id}.png`;

  return {
    id: data.id,
    name: data.name,
    types: data.types.map((t) => t.type.name),
    bst: data.stats.reduce((acc, s) => acc + s.base_stat, 0),
    sprite,
    spriteArtwork:
      data.sprites.other?.["official-artwork"]?.front_default ||
      data.sprites.front_default ||
      sprite,
  };
}

async function buildPool() {
  const { count: limit } = await fetchJson<{ count: number }>(
    "https://pokeapi.co/api/v2/pokemon-species?limit=1"
  );
  console.log(`Fetching national dex (1 to ${limit}). Alternate forms stay out.`);
  const pool: PoolPokemon[] = [];
  const batchSize = 20;

  for (let i = 1; i <= limit; i += batchSize) {
    const end = Math.min(i + batchSize - 1, limit);
    const batch = await Promise.all(
      Array.from({ length: end - i + 1 }, (_, offset) =>
        fetchJson<PokeApiPokemon>(
          `https://pokeapi.co/api/v2/pokemon/${i + offset}`
        ).then(toPoolPokemon)
      )
    );
    pool.push(...batch);
    console.log(`Fetched ${pool.length}/${limit} Pokemon...`);
    if (end < limit) await delay(200);
  }

  if (pool.length !== limit) {
    throw new Error(`Pool incompleto: ${pool.length}/${limit}. Arquivo não foi gravado.`);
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
