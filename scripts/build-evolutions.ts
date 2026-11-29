import fs from "node:fs/promises";
import path from "node:path";

type NamedResource = { name: string; url: string };

type EvolutionLink = {
  species: NamedResource;
  evolves_to: EvolutionLink[];
};

type EvolutionChain = {
  id: number;
  chain: EvolutionLink;
};

type ChainList = {
  count: number;
  next: string | null;
  results: NamedResource[];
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

function speciesId(url: string): number {
  const match = url.match(/\/pokemon-species\/(\d+)\/?$/);
  if (!match) throw new Error(`URL de espécie sem id: ${url}`);
  return Number(match[1]);
}

function collectEvolving(link: EvolutionLink, evolves: Set<number>) {
  if (link.evolves_to.length > 0) evolves.add(speciesId(link.species.url));
  for (const next of link.evolves_to) collectEvolving(next, evolves);
}

async function listChains(): Promise<string[]> {
  const urls: string[] = [];
  let next: string | null = "https://pokeapi.co/api/v2/evolution-chain?limit=200";
  while (next) {
    const page: ChainList = await fetchJson<ChainList>(next);
    urls.push(...page.results.map((item) => item.url));
    next = page.next;
    console.log(`Cadeias listadas: ${urls.length}/${page.count}`);
  }
  return urls;
}

async function buildEvolutions() {
  const urls = await listChains();
  const evolves = new Set<number>();
  const batchSize = 20;

  for (let index = 0; index < urls.length; index += batchSize) {
    const batch = urls.slice(index, index + batchSize);
    const chains = await Promise.all(
      batch.map((url) => fetchJson<EvolutionChain>(url)),
    );
    for (const chain of chains) collectEvolving(chain.chain, evolves);
    console.log(`Cadeias lidas: ${Math.min(index + batchSize, urls.length)}/${urls.length}`);
    if (index + batchSize < urls.length) await delay(150);
  }

  const ids = [...evolves].sort((a, b) => a - b);
  const mustEvolve = [1, 2, 4, 5, 25, 74, 75, 129, 133, 172];
  const mustNotEvolve = [3, 6, 26, 76, 128, 130, 134];
  for (const id of mustEvolve) {
    if (!evolves.has(id)) throw new Error(`Espécie ${id} deveria evoluir.`);
  }
  for (const id of mustNotEvolve) {
    if (evolves.has(id)) throw new Error(`Espécie ${id} não deveria evoluir.`);
  }

  const outPath = path.join(process.cwd(), "data", "evolves.json");
  await fs.writeFile(outPath, `${JSON.stringify(ids, null, 2)}\n`, "utf-8");
  console.log(`Salvas ${ids.length} espécies que evoluem em data/evolves.json`);
}

buildEvolutions().catch((error) => {
  console.error(error);
  process.exit(1);
});
