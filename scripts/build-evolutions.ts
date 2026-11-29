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

function collectEvolved(link: EvolutionLink, evolved: Set<number>) {
  for (const next of link.evolves_to) {
    evolved.add(speciesId(next.species.url));
    collectEvolved(next, evolved);
  }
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
  const evolved = new Set<number>();
  const batchSize = 20;

  for (let index = 0; index < urls.length; index += batchSize) {
    const batch = urls.slice(index, index + batchSize);
    const chains = await Promise.all(
      batch.map((url) => fetchJson<EvolutionChain>(url)),
    );
    for (const chain of chains) collectEvolved(chain.chain, evolved);
    console.log(`Cadeias lidas: ${Math.min(index + batchSize, urls.length)}/${urls.length}`);
    if (index + batchSize < urls.length) await delay(150);
  }

  const ids = [...evolved].sort((a, b) => a - b);
  const mustBeEvolution = [2, 3, 5, 6, 25, 26, 75, 76, 130, 134];
  const mustBeBase = [1, 4, 74, 128, 129, 132, 133, 172];
  for (const id of mustBeEvolution) {
    if (!evolved.has(id)) throw new Error(`Espécie ${id} deveria ser uma evolução.`);
  }
  for (const id of mustBeBase) {
    if (evolved.has(id)) throw new Error(`Espécie ${id} deveria ser a primeira forma.`);
  }

  const outPath = path.join(process.cwd(), "data", "evolved.json");
  await fs.writeFile(outPath, `${JSON.stringify(ids, null, 2)}\n`, "utf-8");
  console.log(`Salvas ${ids.length} espécies que já são evolução em data/evolved.json`);
}

buildEvolutions().catch((error) => {
  console.error(error);
  process.exit(1);
});
