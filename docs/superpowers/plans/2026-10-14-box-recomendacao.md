# Box do treinador e ranking restrito — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O usuário marca as espécies que tem e, com o interruptor Minha box ligado, o ranking só usa essa lista.

**Architecture:** Uma lista `boxIds` no `User`. Server Actions leem e alternam um id. O motor ganha um argumento opcional de ids permitidos, ao lado do filtro de região. A arena só abre o painel; o interruptor mora na tela de recomendação e a preferência fica no `localStorage`.

**Tech Stack:** Next.js App Router, TypeScript, Prisma/PostgreSQL, Server Actions, `node:test`.

## Global Constraints

- Uma box por conta: `pokemonIds` persistidos em `User.boxIds Int[]`, padrão vazio.
- Id fora do pool é rejeitado. Id repetido entra uma vez. Lista vazia é válida. Sem teto artificial.
- Interruptor **Minha box** ao lado do filtro de região. Desligado, o motor ignora a box. Ligado, candidatos = interseção da box com a região, menos o time da arena.
- Interruptor começa desligado. `localStorage` chave `pokesad-box-filter`, valores `"on"` ou `"off"`. Não vai para o banco.
- O oponente continua vindo do dex inteiro.
- O time completo guloso usa o mesmo recorte.
- Box vazia com interruptor ligado: texto “Sua box está vazia” e botão que abre o painel. Sem top 5.
- Interseção vazia com box não vazia: “Nenhum Pokémon da sua box entra nesse ranking.”
- Comentários e textos de interface em português do Brasil. Identificadores em inglês.
- Fora: quantidade, apelido, golpes, itens, formas alternativas e mais de uma box.
- Fórmula de score, pesos e modos não mudam.

## File structure

- Create: `src/features/box/validate.ts` — validação pura da lista de espécies.
- Create: `src/features/box/validate.test.ts` — testes dessa validação.
- Modify: `prisma/schema.prisma` — `User.boxIds`.
- Create: `prisma/migrations/20261014140000_add_user_box/migration.sql` — coluna nova.
- Create: `src/actions/box/get.ts` — lê a box da sessão.
- Create: `src/actions/box/toggle.ts` — inclui ou remove um id.
- Modify: `src/components/pokemon-search-modal.tsx` — espécies marcadas continuam clicáveis.
- Modify: `src/components/retro-nav-menu.tsx` — item Minha box.
- Modify: `src/components/team-builder-arena.tsx` — repassa abertura e contagem.
- Modify: `src/components/pokesad-app.tsx` — estado da box e o painel, visível na arena e na decisão.
- Modify: `src/features/engine/recommend.ts` — recorte opcional por ids.
- Create: `src/features/engine/recommend.test.ts` — box, região, vazio e o caso Golem/Gyarados.
- Modify: `src/components/recommendation-view.tsx` — interruptor, preferência e os dois vazios.

As tasks 1–3 entregam a box cadastrável com a arena igual. As tasks 4–5 entregam o ranking restrito. Não separar em dois planos: a segunda entrega usa a lista e as actions da primeira.

---

### Task 1: Validar ids da box

**Files:**
- Create: `src/features/box/validate.ts`
- Test: `src/features/box/validate.test.ts`

**Interfaces:**
- Consumes: nada
- Produces: `validateBoxIds(ids: number[], isKnown: (id: number) => boolean): { ok: true; ids: number[] } | { ok: false; error: "Pokémon inválido." }`

- [ ] **Step 1: Write the failing test**

Criar `src/features/box/validate.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { validateBoxIds } from "./validate.ts";

const known = new Set([1, 6, 25, 76]);
const isKnown = (id: number) => known.has(id);

test("lista vazia é uma box válida", () => {
  assert.deepEqual(validateBoxIds([], isKnown), { ok: true, ids: [] });
});

test("id repetido entra uma vez, na primeira ocorrência", () => {
  assert.deepEqual(validateBoxIds([25, 6, 25, 1], isKnown), { ok: true, ids: [25, 6, 1] });
});

test("id desconhecido ou não inteiro rejeita a lista", () => {
  assert.deepEqual(validateBoxIds([25, 9999], isKnown), { ok: false, error: "Pokémon inválido." });
  assert.deepEqual(validateBoxIds([1.5], isKnown), { ok: false, error: "Pokémon inválido." });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/features/box/validate.test.ts`

Expected: FAIL, cannot find module `./validate.ts`.

- [ ] **Step 3: Write minimal implementation**

Criar `src/features/box/validate.ts`:

```ts
export function validateBoxIds(
  ids: number[],
  isKnown: (id: number) => boolean,
): { ok: true; ids: number[] } | { ok: false; error: "Pokémon inválido." } {
  const seen = new Set<number>();
  const next: number[] = [];
  for (const id of ids) {
    if (!Number.isInteger(id) || !isKnown(id)) {
      return { ok: false, error: "Pokémon inválido." };
    }
    if (seen.has(id)) continue;
    seen.add(id);
    next.push(id);
  }
  return { ok: true, ids: next };
}
```

Não reutilizar `validatePokemonIds`: ela exige de 1 a 6 Pokémon e rejeita lista vazia.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/features/box/validate.test.ts`

Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/box/validate.ts src/features/box/validate.test.ts
git commit -m "$(cat <<'EOF'
feat: valida a lista de espécies da box

EOF
)"
```

---

### Task 2: Gravar a box na conta

**Files:**
- Modify: `prisma/schema.prisma` (model `User`)
- Create: `prisma/migrations/20261014140000_add_user_box/migration.sql`
- Create: `src/actions/box/get.ts`
- Create: `src/actions/box/toggle.ts`

**Interfaces:**
- Consumes: `validateBoxIds` da task 1; `requireUserId` de `src/actions/team/session.ts`; `getPokemonById` de `src/features/pokemon/pool.ts`; `prisma` de `src/lib/prisma.ts`
- Produces:
  - `getBox(): Promise<{ ok: true; pokemonIds: number[] } | { ok: false; error: "Não autenticado." }>`
  - `toggleBoxPokemon(id: number): Promise<{ ok: true; pokemonIds: number[] } | { ok: false; error: "Não autenticado." | "Pokémon inválido." }>`

- [ ] **Step 1: Add the column**

Em `model User`, depois de `theme`:

```prisma
  boxIds        Int[]     @default([])
```

Criar `prisma/migrations/20261014140000_add_user_box/migration.sql`:

```sql
-- AlterTable
ALTER TABLE "user" ADD COLUMN "boxIds" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[];
```

- [ ] **Step 2: Apply the migration and regenerate the client**

O arquivo SQL já está escrito. Não rode `migrate dev --name`: isso criaria uma segunda pasta.

Run: `npx prisma migrate deploy --config prisma/prisma7.config.ts && npx prisma generate --config prisma/prisma7.config.ts`

Expected: coluna `boxIds` no `user` e client gerado sem erro. Se o deploy pedir reset, pare. Não resete o banco.

- [ ] **Step 3: Write the actions**

Criar `src/actions/box/get.ts`:

```ts
"use server";

import { requireUserId } from "@/actions/team/session";
import { prisma } from "@/lib/prisma";

export async function getBox(): Promise<
  { ok: true; pokemonIds: number[] } | { ok: false; error: "Não autenticado." }
> {
  const session = await requireUserId();
  if (!session.ok) return session;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { boxIds: true },
  });
  if (!user) return { ok: false, error: "Não autenticado." };
  return { ok: true, pokemonIds: user.boxIds };
}
```

Criar `src/actions/box/toggle.ts`:

```ts
"use server";

import { requireUserId } from "@/actions/team/session";
import { validateBoxIds } from "@/features/box/validate";
import { getPokemonById } from "@/features/pokemon/pool";
import { prisma } from "@/lib/prisma";

const isKnown = (id: number) => getPokemonById(id) !== undefined;

export async function toggleBoxPokemon(id: number): Promise<
  { ok: true; pokemonIds: number[] } | { ok: false; error: "Não autenticado." | "Pokémon inválido." }
> {
  const session = await requireUserId();
  if (!session.ok) return session;

  const incoming = validateBoxIds([id], isKnown);
  if (!incoming.ok) return incoming;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { boxIds: true },
  });
  if (!user) return { ok: false, error: "Não autenticado." };

  const has = user.boxIds.includes(id);
  const pokemonIds = has ? user.boxIds.filter((owned) => owned !== id) : [...user.boxIds, id];
  await prisma.user.update({
    where: { id: session.userId },
    data: { boxIds: pokemonIds },
  });
  return { ok: true, pokemonIds };
}
```

Não há teste de banco neste repositório. A validação já está coberta na task 1. Estas actions só leem a sessão, validam o id e gravam o array.

- [ ] **Step 4: Typecheck the actions**

Run: `npx tsc --noEmit --pretty false`

Expected: nenhum erro novo em `src/actions/box/`.

- [ ] **Step 5: Commit**

```bash
git add prisma/schema.prisma prisma/migrations/20261014140000_add_user_box/migration.sql src/actions/box/get.ts src/actions/box/toggle.ts
git commit -m "$(cat <<'EOF'
feat: grava a box de espécies na conta

EOF
)"
```

A pasta commitada é só `prisma/migrations/20261014140000_add_user_box/`.

---

### Task 3: Cadastrar a box na interface

**Files:**
- Modify: `src/components/pokemon-search-modal.tsx`
- Modify: `src/components/retro-nav-menu.tsx`
- Modify: `src/components/team-builder-arena.tsx`
- Modify: `src/components/pokesad-app.tsx`

**Interfaces:**
- Consumes: `getBox()` e `toggleBoxPokemon(id)` da task 2
- Produces: painel aberto por `onOpenBox`. `PokeSadApp` guarda `boxIds: number[]` e passa `boxCount` / `onOpenBox` para a arena. O painel usa `PokemonSearchModal` com `markedIds`, `hint` e `countLabel`.

Não há runner de componente. A checagem desta task é o fluxo no navegador, no fim.

- [ ] **Step 1: Let the search modal show owned species as still clickable**

Em `PokemonSearchModalProps`, adicionar:

```ts
  markedIds?: number[];
  hint?: string;
  countLabel?: string;
```

Na assinatura, default `markedIds = []`.

Onde o badge de contagem é renderizado (`currentCount !== undefined`), mostrar `countLabel` quando ele existir, senão `{currentCount}/{maxCount}`. `isFull` continua dependendo só de `currentCount` e `maxCount`. Não passar `currentCount` no painel da box, para o aviso de time cheio não aparecer.

No card de cada Pokémon, tratar `markedIds.includes(pokemon.id)` como marcado, sem desabilitar o botão. `taken` (já no time) continua desabilitado. Classe do marcado: `border-foreground bg-muted/40`. Badge, no lugar de "NO TIME" quando só está marcado:

```tsx
{taken ? (
  <span className="inline-block text-[8px] retro bg-foreground text-background px-1.5 py-0.5 font-bold tracking-wider">
    NO TIME
  </span>
) : markedIds.includes(pokemon.id) ? (
  <span className="inline-block text-[8px] retro bg-foreground text-background px-1.5 py-0.5 font-bold tracking-wider">
    NA BOX
  </span>
) : isFull ? (
  <span className="inline-block text-[8px] retro text-muted-foreground font-bold">
    TIME CHEIO
  </span>
) : null}
```

Trocar a dica fixa de “adicionar à equipe” por: se `hint` existir, mostrar `hint`; senão, manter o texto atual quando `!closeOnSelect && !isFull`.

- [ ] **Step 2: Add the START menu entry**

Em `RetroNavMenuProps`:

```ts
  boxCount: number;
  onOpenBox: () => void;
```

Dentro do bloco GERENCIAMENTO, depois do botão BIBLIOTECA DE TIMES, um segundo botão com o mesmo estilo. Ícone `Box` de `lucide-react`. Texto `MINHA BOX`. Badge `{boxCount}`. Clique: `playRetroSelectSound()`, `setOpen(false)`, `onOpenBox()`.

- [ ] **Step 3: Thread the opener through the arena**

Em `TeamBuilderArenaProps`:

```ts
  boxCount: number;
  onOpenBox: () => void;
```

Repassar os dois para o único `<RetroNavMenu>` (por volta da linha 507).

- [ ] **Step 4: Own the box in the app shell**

Em `src/components/pokesad-app.tsx`, importar `useEffect`, `getBox`, `toggleBoxPokemon` e `PokemonSearchModal`.

Estado:

```ts
  const [boxIds, setBoxIds] = useState<number[]>([]);
  const [boxOpen, setBoxOpen] = useState(false);
```

O `useEffect` fica junto dos outros hooks, no topo de `PokeSadApp`, antes de qualquer `return`:

```ts
  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    void getBox().then((result) => {
      if (!cancelled && result.ok) setBoxIds(result.pokemonIds);
    });
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);
```

Função no corpo do componente:

```ts
  async function toggleOwned(id: number) {
    const result = await toggleBoxPokemon(id);
    if (result.ok) setBoxIds(result.pokemonIds);
  }
```

Passar para `TeamBuilderArena`: `boxCount={boxIds.length}` e `onOpenBox={() => setBoxOpen(true)}`.

O painel precisa existir na arena e na decisão, senão o botão da task 5 não tem onde abrir. Renderizar `PokemonSearchModal` nos dois returns (decisão e arena), com as mesmas props:

```tsx
      <PokemonSearchModal
        isOpen={boxOpen}
        onClose={() => setBoxOpen(false)}
        onSelect={(pokemon) => void toggleOwned(pokemon.id)}
        title="MINHA BOX"
        markedIds={boxIds}
        closeOnSelect={false}
        countLabel={String(boxIds.length)}
        hint="Clique para marcar ou desmarcar. A box grava na hora."
      />
```

- [ ] **Step 5: Check the flow in the browser**

Com `npm run dev` já rodando, entrar logado:

1. START → MINHA BOX abre a busca, com contagem 0.
2. Clicar Pikachu marca NA BOX e a contagem vai para 1 sem fechar o painel.
3. Clicar de novo desmarca.
4. Marcar de novo, fechar, recarregar a página. Pikachu continua na box.
5. Adicionar um Pokémon ao time da arena continua desabilitando quem já está no time. O fluxo do time não ganha badge NA BOX.

- [ ] **Step 6: Commit**

```bash
git add src/components/pokemon-search-modal.tsx src/components/retro-nav-menu.tsx src/components/team-builder-arena.tsx src/components/pokesad-app.tsx
git commit -m "$(cat <<'EOF'
feat: abre a box no menu START e grava cada clique

EOF
)"
```

---

### Task 4: Recortar o motor pela box

**Files:**
- Modify: `src/features/engine/recommend.ts`
- Test: `src/features/engine/recommend.test.ts`

**Interfaces:**
- Consumes: `filterByRegions`, `POKEMON_POOL`, `getPokemonById`
- Produces: `getRecommendations(..., boxIds: readonly number[] | null = null)`. `null` não recorta. Lista, inclusive vazia, recorta. O guloso usa o mesmo recorte.

- [ ] **Step 1: Write the failing test**

Criar `src/features/engine/recommend.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { getPokemonById } from "../pokemon/pool.ts";
import { getRecommendations } from "./recommend.ts";

function must(id: number) {
  const pokemon = getPokemonById(id);
  if (!pokemon) throw new Error(`Pokémon ${id} fora do pool`);
  return pokemon;
}

const charizard = must(6);
const pikachu = must(25);
const golem = must(76);
const gyarados = must(130);
const chikorita = must(152);

test("box restringe candidatos e deixa de fora quem já está no time", () => {
  const result = getRecommendations([golem], [charizard], "opponent", undefined, 5, [], [76, 130]);
  assert.deepEqual(
    result.ranking.map((item) => item.pokemon.id),
    [130],
  );
});

test("box e região se cruzam", () => {
  const result = getRecommendations(
    [],
    [charizard],
    "opponent",
    undefined,
    5,
    ["johto"],
    [76, chikorita.id],
  );
  assert.deepEqual(
    result.ranking.map((item) => item.pokemon.id),
    [chikorita.id],
  );
});

test("box vazia não completa o time com o dex", () => {
  const result = getRecommendations([pikachu], [charizard], "opponent", undefined, 5, [], []);
  assert.deepEqual(result.ranking, []);
  assert.deepEqual(
    result.fullTeamPreview?.map((pokemon) => pokemon.id),
    [pikachu.id],
  );
});

test("sem box, Golem e Gyarados contra Charizard mantêm o score obrigatório", () => {
  const result = getRecommendations([], [charizard], "opponent", undefined, 1025);
  const byId = new Map(result.ranking.map((item) => [item.pokemon.id, item]));
  const golemRow = byId.get(golem.id);
  const gyaradosRow = byId.get(gyarados.id);
  assert.equal(golemRow?.components.attack, 1);
  assert.equal(golemRow?.components.defense, 0.75);
  assert.equal(golemRow?.components.stats, 0.825);
  assert.equal(golemRow?.score, 86);
  assert.equal(gyaradosRow?.components.attack, 0.75);
  assert.equal(gyaradosRow?.components.defense, 0.5);
  assert.equal(gyaradosRow?.components.stats, 0.9);
  assert.equal(gyaradosRow?.score, 70.75);
  assert.equal(result.fullTeamPreview?.length, 6);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/features/engine/recommend.test.ts`

Expected: FAIL. O primeiro teste devolve mais do que o Gyarados, porque o sétimo argumento ainda é ignorado.

- [ ] **Step 3: Write minimal implementation**

Em `getRecommendations`, adicionar o parâmetro no fim:

```ts
  boxIds: readonly number[] | null = null,
```

Incluir esta função no arquivo, acima de `getRecommendations`:

```ts
function candidates(
  excluded: ReadonlySet<number>,
  regions: readonly RegionId[],
  boxIds: readonly number[] | null,
): Pokemon[] {
  const allowed = boxIds === null ? null : new Set(boxIds);
  return filterByRegions(POKEMON_POOL, regions).filter(
    (pokemon) => !excluded.has(pokemon.id) && (allowed === null || allowed.has(pokemon.id)),
  );
}
```

Substituir o filtro do ranking:

```ts
  const candidatePool = candidates(excludedIds, regions, boxIds);
```

Substituir o filtro do guloso:

```ts
      const nextPool = candidates(currentExcluded, regions, boxIds);
```

Não alterar score, ordenação nem justificativas.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/features/engine/recommend.test.ts`

Expected: PASS, 4 tests. O último percorre o pool inteiro; pode levar alguns segundos.

- [ ] **Step 5: Commit**

```bash
git add src/features/engine/recommend.ts src/features/engine/recommend.test.ts
git commit -m "$(cat <<'EOF'
feat: restringe o ranking às espécies da box

EOF
)"
```

---

### Task 5: Interruptor Minha box na recomendação

**Files:**
- Modify: `src/components/pokesad-app.tsx`
- Modify: `src/components/recommendation-view.tsx`

**Interfaces:**
- Consumes: `getRecommendations(..., boxIds)` da task 4; `boxIds` e `setBoxOpen` da task 3
- Produces: prop `boxIds: readonly number[]` e `onOpenBox: () => void` em `RecommendationView`. Preferência em `localStorage` `pokesad-box-filter`.

- [ ] **Step 1: Pass the box into the decision screen**

No return de `activeStep === "decision"`, nas props de `RecommendationView`:

```tsx
          boxIds={boxIds}
          onOpenBox={() => setBoxOpen(true)}
```

O `PokemonSearchModal` da task 3 já está nesse return.

- [ ] **Step 2: Remember the switch and call the engine with the list**

Em `RecommendationViewProps`:

```ts
  boxIds: readonly number[];
  onOpenBox: () => void;
```

Estado inicial:

```ts
  const [useBox, setUseBox] = useState(false);

  useEffect(() => {
    setUseBox(window.localStorage.getItem("pokesad-box-filter") === "on");
  }, []);
```

Não ler `localStorage` no inicializador de `useState`: o componente também renderiza no servidor.

Função:

```ts
  function toggleUseBox() {
    playRetroSelectSound();
    setUseBox((current) => {
      const next = !current;
      window.localStorage.setItem("pokesad-box-filter", next ? "on" : "off");
      return next;
    });
  }
```

Incluir `useBox` e `boxIds` no `requestKey`. Na chamada:

```ts
          useBox ? boxIds : null,
```

como último argumento de `getRecommendations`. Colocar `useBox` e `boxIds` nas dependências do `useMemo` do `requestKey` e do `useEffect`.

- [ ] **Step 3: Draw the switch and the two empty states**

Na faixa que já contém `<RegionFilter>` (a `div` com `border-t-2`), depois do filtro, um botão:

```tsx
          <button
            type="button"
            onClick={toggleUseBox}
            className={`px-2 py-1 border-2 cursor-pointer whitespace-nowrap shrink-0 uppercase text-[8px] sm:text-[9px] retro ${
              useBox
                ? "bg-foreground text-background border-foreground font-bold"
                : "bg-background text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            Minha box ({boxIds.length})
          </button>
```

No bloco do ranking, substituir o ramo `result.ranking.length === 0` por três casos, nesta ordem:

1. `useBox && boxIds.length === 0`: parágrafo com “Sua box está vazia” e um botão “Cadastrar” que chama `onOpenBox` e `playRetroSelectSound`. Não listar cards.
2. `result.ranking.length === 0 && useBox`: parágrafo “Nenhum Pokémon da sua box entra nesse ranking.”
3. `result.ranking.length === 0`: manter “Nenhum candidato nessa região.”

O botão Cadastrar usa as classes semânticas `bg-background text-foreground border-foreground`, não preto ou branco fixos.

- [ ] **Step 4: Check the flow in the browser**

1. Com a box vazia, avançar para a decisão. O ranking segue o dex. Ligar Minha box mostra “Sua box está vazia” e some o top 5.
2. Cadastrar abre o painel. Marcar Golem e Gyarados. Voltar ao ranking com o interruptor ligado: os dois aparecem, Golem na frente, contra o Charizard padrão.
3. Desligar o interruptor: o ranking volta a ter candidatos de fora da box.
4. Recarregar: o interruptor permanece como foi deixado.
5. Ligar de novo, filtrar uma região que não contém Golem nem Gyarados: “Nenhum Pokémon da sua box entra nesse ranking.”
6. Conferir o botão nos temas claro e escuro. Texto do interruptor ligado usa `text-background` em cima de `bg-foreground`. O botão Cadastrar usa `text-foreground`.

- [ ] **Step 5: Commit**

```bash
git add src/components/pokesad-app.tsx src/components/recommendation-view.tsx
git commit -m "$(cat <<'EOF'
feat: filtra a recomendação pela box quando o interruptor está ligado

EOF
)"
```

---

## Spec coverage

- Lista no usuário, uma box, sem quantidade: task 2.
- Validação de id, duplicata e lista vazia: task 1.
- Menu START, painel, clique grava, busca reutilizada: task 3.
- Interruptor, localStorage, dois vazios, oponente fora do recorte, guloso no mesmo recorte: tasks 4 e 5.
- Score Golem 86 e Gyarados 70,75 com argumento omitido: task 4.
