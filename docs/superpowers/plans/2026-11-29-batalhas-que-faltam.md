# Batalhas que faltam na jornada — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Completar as lutas de FireRed e LeafGreen que ainda não estão em **Contra quem**: as nove do Blue, que dependem do inicial, e a volta à Liga depois das Ilhas Sevii.

**Architecture:** A jornada continua pura em `src/features/journey/journey.ts`. `JourneySelection` ganha `starterId`. Ginásios e a primeira Elite Four ignoram o inicial. Cada luta do Blue lê o time em `BLUE_TEAMS[battleId][starterId]`. Sem inicial, `teamIdsForBattle` devolve `null` e o botão não preenche a equipe. A fórmula, os pesos e o pool do jogador não mudam. Os iniciais continuam fora da lista do jogador, mesmo quando o Blue os usa.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript estrito, `node --test` via `npm test`, sprites gen 3 de `https://play.pokemonshowdown.com/sprites/trainers/<nome>-gen3.png` em `public/journey/`.

## Global Constraints

- Textos de interface, testes e `AGENTS.md` em português do Brasil. Identificadores em inglês.
- A fórmula de `src/features/engine` não muda. Movimento, habilidade, item e nível não entram no time.
- FireRed e LeafGreen usam o mesmo time. O que muda o Blue é o inicial do jogador, não a versão.
- O jogador escolhe Bulbasaur, Charmander ou Squirtle. O Blue usa a linha que tem vantagem: Bulbasaur → Charmander, Charmander → Squirtle, Squirtle → Bulbasaur.
- Escolha antiga em `localStorage` sem `starterId` continua válida e fica com `starterId: null`.
- Trocar de FireRed para LeafGreen conserva marco, luta e inicial.
- **Contra quem** só aparece no modo oponente.
- Um commit por corte, mensagem `tipo: descrição no infinitivo`, sem ponto final.
- No FireRed e no LeafGreen não existe revancha de ginásio. A volta é só a Liga.

## O que já está

Oito ginásios, a primeira Lorelei, Bruno, Agatha e Lance, e o marco **Até o interior do Mt. Ember** (Slugma e Magcargo, sem luta).

## Três cortes

Cada corte vira um pull request e deixa o app jogável.

1. **Inicial e as oito primeiras lutas do Blue**, mais a final no Indigo Plateau. Os marcos de espécies já existem, menos o laboratório do Oak, que nasce vazio.
2. **Ilhas Four a Seven.** Só espécies. Sem líder. A revanche só liga esse marco.
3. **Volta à Liga.** Lorelei, Bruno, Agatha e Lance com time novo, e a nona luta do Blue.

Fora deste plano: o botão do VLibras por cima da lixeira do Onix, e a comparação dos três iniciais contra Brock e Misty. O campo `starterId` deixa essa comparação para outra task.

---

## Mapa de arquivos

- **Modify:** `src/features/journey/journey.ts` — `starterId`, times do Blue, volta da Liga, marco vazio de Pallet e, no corte 2, o marco das ilhas.
- **Test:** `src/features/journey/journey.test.ts` — um teste por luta, com os três iniciais.
- **Modify:** `src/components/journey-panel.tsx` — fila **Meu inicial** e luta do Blue só com inicial escolhido.
- **Modify:** `src/components/team-builder-arena.tsx` e `src/components/pokesad-app.tsx` — `teamIdsForBattle(battleId, starterId)`.
- **Create:** `public/journey/blue.png` — sprite gen 3 do Blue, 80×80.
- **Modify:** `AGENTS.md` — RN16 e a seção de próximos marcos, no mesmo commit do corte.

---

## Times do Blue

Ordem de envio. Ids da Pokédex nacional. A chave é o inicial do jogador.

### `pallet` — laboratório do Oak

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Charmander `[4]` |
| charmander | Squirtle `[7]` |
| squirtle | Bulbasaur `[1]` |

### `route-22` — primeira Rota 22

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Pidgey, Charmander `[16, 4]` |
| charmander | Pidgey, Squirtle `[16, 7]` |
| squirtle | Pidgey, Bulbasaur `[16, 1]` |

### `cerulean-rival` — Cerulean, antes da Misty

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Pidgeotto, Abra, Rattata, Charmander `[17, 63, 19, 4]` |
| charmander | Pidgeotto, Abra, Rattata, Squirtle `[17, 63, 19, 7]` |
| squirtle | Pidgeotto, Abra, Rattata, Bulbasaur `[17, 63, 19, 1]` |

### `ss-anne`

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Pidgeotto, Raticate, Kadabra, Charmeleon `[17, 20, 64, 5]` |
| charmander | Pidgeotto, Raticate, Kadabra, Wartortle `[17, 20, 64, 8]` |
| squirtle | Pidgeotto, Raticate, Kadabra, Ivysaur `[17, 20, 64, 2]` |

### `tower` — Torre Pokémon

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Pidgeotto, Exeggcute, Gyarados, Kadabra, Charmeleon `[17, 102, 130, 64, 5]` |
| charmander | Pidgeotto, Growlithe, Exeggcute, Kadabra, Wartortle `[17, 58, 102, 64, 8]` |
| squirtle | Pidgeotto, Gyarados, Growlithe, Kadabra, Ivysaur `[17, 130, 58, 64, 2]` |

### `silph`

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Pidgeot, Exeggcute, Gyarados, Alakazam, Charizard `[18, 102, 130, 65, 6]` |
| charmander | Pidgeot, Growlithe, Exeggcute, Alakazam, Blastoise `[18, 58, 102, 65, 9]` |
| squirtle | Pidgeot, Gyarados, Growlithe, Alakazam, Venusaur `[18, 130, 58, 65, 3]` |

### `route-22-league` — Rota 22 a caminho da Liga

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Pidgeot, Rhyhorn, Exeggcute, Gyarados, Alakazam, Charizard `[18, 111, 102, 130, 65, 6]` |
| charmander | Pidgeot, Rhyhorn, Growlithe, Exeggcute, Alakazam, Blastoise `[18, 111, 58, 102, 65, 9]` |
| squirtle | Pidgeot, Rhyhorn, Gyarados, Growlithe, Alakazam, Venusaur `[18, 111, 130, 58, 65, 3]` |

### `champion` — primeira final

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Pidgeot, Alakazam, Rhydon, Exeggutor, Gyarados, Charizard `[18, 65, 112, 103, 130, 6]` |
| charmander | Pidgeot, Alakazam, Rhydon, Arcanine, Exeggutor, Blastoise `[18, 65, 112, 59, 103, 9]` |
| squirtle | Pidgeot, Alakazam, Rhydon, Gyarados, Arcanine, Venusaur `[18, 65, 112, 130, 59, 3]` |

### `champion-rematch` — depois das Ilhas Sevii

| Inicial do jogador | Time |
| --- | --- |
| bulbasaur | Heracross, Alakazam, Tyranitar, Exeggutor, Gyarados, Charizard `[214, 65, 248, 103, 130, 6]` |
| charmander | Heracross, Alakazam, Tyranitar, Arcanine, Exeggutor, Blastoise `[214, 65, 248, 59, 103, 9]` |
| squirtle | Heracross, Alakazam, Tyranitar, Gyarados, Arcanine, Venusaur `[214, 65, 248, 130, 59, 3]` |

## Volta da Elite Four

Iguais nas duas versões. Não dependem do inicial.

| Luta | Time |
| --- | --- |
| Lorelei | Dewgong, Cloyster, Piloswine, Jynx, Lapras `[87, 91, 221, 124, 131]` |
| Bruno | Steelix, Hitmonchan, Hitmonlee, Steelix, Machamp `[208, 107, 106, 208, 68]` |
| Agatha | Gengar, Crobat, Misdreavus, Arbok, Gengar `[94, 169, 200, 24, 94]` |
| Lance | Gyarados, Dragonite, Kingdra, Aerodactyl, Dragonite `[130, 149, 230, 142, 149]` |

## Marcos ligados a cada luta

| Luta | `checkpointId` | Lista de espécies |
| --- | --- | --- |
| Laboratório | `pallet` | vazia. O jogador só tem o inicial, e o inicial continua fora do ranking |
| Primeira Rota 22 | `viridian-forest` | a que já existe |
| Cerulean | `cerulean` | a da versão escolhida |
| S.S. Anne | `vermilion` | a da versão escolhida |
| Torre | `fuchsia` | a da versão escolhida |
| Silph Co. | `saffron` | a da versão escolhida |
| Segunda Rota 22 e a primeira final | `league` | a que já existe |
| Volta da Liga e a nona do Blue | `sevii` | a do corte 2 |

`selectBattle` de ginásio e da primeira Elite Four não apaga `starterId`. `selectGame` entre FireRed e LeafGreen também não.

---

### Task 1: campo do inicial

**Files:**
- Modify: `src/features/journey/journey.ts`
- Test: `src/features/journey/journey.test.ts`

**Interfaces:**
- Produces: `JourneyStarterId`, `JOURNEY_STARTERS`, `starterId` em `JourneySelection`, `selectStarter`

- [ ] **Step 1: Escrever o teste que falha**

```typescript
test("o inicial entra na escolha e uma gravação antiga segue sem ele", () => {
  const withStarter = selectStarter(selectGame("firered"), "charmander");
  assert.equal(withStarter.starterId, "charmander");
  assert.equal(withStarter.checkpointId, null);
  assert.deepEqual(parseJourney(serializeJourney(withStarter)), withStarter);
  assert.equal(
    parseJourney(JSON.stringify({ gameId: "leafgreen", checkpointId: "league", battleId: "lance" })).starterId,
    null,
  );
  const kept = selectGame("leafgreen", withStarter);
  assert.equal(kept.starterId, "charmander");
  assert.equal(kept.gameId, "leafgreen");
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test --test-name-pattern "inicial entra" src/features/journey/journey.test.ts`

Expected: FAIL, `selectStarter` não exportado.

- [ ] **Step 3: Implementar o mínimo**

```typescript
export type JourneyStarterId = "bulbasaur" | "charmander" | "squirtle";

export const JOURNEY_STARTERS: readonly { id: JourneyStarterId; label: string }[] = [
  { id: "bulbasaur", label: "Bulbasaur" },
  { id: "charmander", label: "Charmander" },
  { id: "squirtle", label: "Squirtle" },
];

export type JourneySelection = {
  gameId: JourneyGameId | null;
  checkpointId: JourneyCheckpointId | null;
  battleId: JourneyBattleId | null;
  starterId: JourneyStarterId | null;
};

export const JOURNEY_NONE: JourneySelection = {
  gameId: null,
  checkpointId: null,
  battleId: null,
  starterId: null,
};

export function selectStarter(
  current: JourneySelection,
  starterId: JourneyStarterId,
): JourneySelection {
  return { ...current, starterId };
}
```

`parseJourney` lê `starterId` só se for um dos três. Qualquer outro valor vira `null`. `selectGame`, `selectCheckpoint`, `selectBattle` e `clearBattle` copiam `starterId`. `JOURNEY_NONE` zera o inicial junto com o jogo.

- [ ] **Step 4: Rodar o teste e ver passar**

Run: `node --test --test-name-pattern "inicial entra" src/features/journey/journey.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/journey/journey.ts src/features/journey/journey.test.ts
git commit -m "feat: guardar o inicial na jornada"
```

---

### Task 2: times do Blue até a primeira final

**Files:**
- Modify: `src/features/journey/journey.ts`
- Test: `src/features/journey/journey.test.ts`
- Create: `public/journey/blue.png`

**Interfaces:**
- Consumes: `JourneyStarterId`
- Produces: `teamIdsForBattle(battleId, starterId)`, `BLUE_BATTLE_IDS`, marco `pallet` com as duas listas vazias

`teamIdsForBattle` passa a receber o inicial. Ginásio e primeira Elite Four ignoram o segundo argumento. Blue sem inicial devolve `null`.

- [ ] **Step 1: Escrever os testes que falham**

Um teste por luta. O de Cerulean, como modelo dos outros:

```typescript
test("o Blue em Cerulean depende do inicial e liga o marco de Cerulean", () => {
  assert.deepEqual(teamIdsForBattle("blue-cerulean", "bulbasaur"), [17, 63, 19, 4]);
  assert.deepEqual(teamIdsForBattle("blue-cerulean", "charmander"), [17, 63, 19, 7]);
  assert.deepEqual(teamIdsForBattle("blue-cerulean", "squirtle"), [17, 63, 19, 1]);
  assert.equal(teamIdsForBattle("blue-cerulean", null), null);
  assert.deepEqual(selectBattle("blue-cerulean", "firered"), {
    gameId: "firered",
    checkpointId: "cerulean",
    battleId: "blue-cerulean",
    starterId: null,
  });
});
```

Repetir com os ids da tabela, nesta ordem de `battleId`:

- `blue-lab` → `pallet`, times `[4]`, `[7]`, `[1]`
- `blue-route-22` → `viridian-forest`, times `[16, 4]`, `[16, 7]`, `[16, 1]`
- `blue-cerulean` → `cerulean`
- `blue-anne` → `vermilion`
- `blue-tower` → `fuchsia`
- `blue-silph` → `saffron`
- `blue-route-22-league` → `league`
- `blue-champion` → `league`

E o marco vazio:

```typescript
test("o laboratório do Oak não libera espécie", () => {
  assert.deepEqual(allowlistFor(selectBattle("blue-lab", "firered")), []);
  assert.deepEqual(allowlistFor(selectBattle("blue-lab", "leafgreen")), []);
});
```

O teste da foto ganha `["blue-lab", "/journey/blue.png"]` e as outras sete lutas com o mesmo arquivo.

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test --test-name-pattern "Blue" src/features/journey/journey.test.ts`

Expected: FAIL, export ausente.

- [ ] **Step 3: Implementar os times e o sprite**

Tabela única:

```typescript
export const BLUE_TEAMS: Record<
  BlueBattleId,
  Record<JourneyStarterId, readonly number[]>
> = {
  "blue-lab": { bulbasaur: [4], charmander: [7], squirtle: [1] },
  "blue-route-22": { bulbasaur: [16, 4], charmander: [16, 7], squirtle: [16, 1] },
  "blue-cerulean": {
    bulbasaur: [17, 63, 19, 4],
    charmander: [17, 63, 19, 7],
    squirtle: [17, 63, 19, 1],
  },
  "blue-anne": {
    bulbasaur: [17, 20, 64, 5],
    charmander: [17, 20, 64, 8],
    squirtle: [17, 20, 64, 2],
  },
  "blue-tower": {
    bulbasaur: [17, 102, 130, 64, 5],
    charmander: [17, 58, 102, 64, 8],
    squirtle: [17, 130, 58, 64, 2],
  },
  "blue-silph": {
    bulbasaur: [18, 102, 130, 65, 6],
    charmander: [18, 58, 102, 65, 9],
    squirtle: [18, 130, 58, 65, 3],
  },
  "blue-route-22-league": {
    bulbasaur: [18, 111, 102, 130, 65, 6],
    charmander: [18, 111, 58, 102, 65, 9],
    squirtle: [18, 111, 130, 58, 65, 3],
  },
  "blue-champion": {
    bulbasaur: [18, 65, 112, 103, 130, 6],
    charmander: [18, 65, 112, 59, 103, 9],
    squirtle: [18, 65, 112, 130, 59, 3],
  },
};
```

`JOURNEY_BATTLES` ganha oito entradas com `label: "Blue"`, `sprite: "/journey/blue.png"` e estes `detail`:

- Laboratório do Oak
- Rota 22
- Cerulean
- S.S. Anne
- Torre Pokémon
- Silph Co.
- Rota 22
- Liga Pokémon

O marco `pallet` tem `label: "No laboratório do Oak"` e as duas listas `[]`.

Baixar o sprite e conferir que é 80×80, como os líderes já gravados:

```bash
curl -fsSL -A "Mozilla/5.0" -o public/journey/blue.png \
  "https://play.pokemonshowdown.com/sprites/trainers/blue-gen3.png"
file public/journey/blue.png
```

Expected: `PNG image data, 80 x 80`.

`teamIdsForBattle`:

```typescript
export function teamIdsForBattle(
  battleId: JourneyBattleId | null,
  starterId: JourneyStarterId | null = null,
): readonly number[] | null {
  if (!battleId) return null;
  if (battleId in BLUE_TEAMS) {
    if (!starterId) return null;
    return BLUE_TEAMS[battleId as BlueBattleId][starterId];
  }
  return JOURNEY_BATTLES.find((item) => item.id === battleId)?.teamIds ?? null;
}
```

Os call sites de `team-builder-arena.tsx` e `pokesad-app.tsx` passam `saved.starterId`.

- [ ] **Step 4: Rodar a suíte**

Run: `npm test`

Expected: PASS, inclusive os testes antigos de `teamIdsForBattle("misty")` com um argumento só.

- [ ] **Step 5: Commit**

```bash
git add src/features/journey/journey.ts src/features/journey/journey.test.ts public/journey/blue.png \
  src/components/team-builder-arena.tsx src/components/pokesad-app.tsx
git commit -m "feat: adicionar as lutas do Blue"
```

---

### Task 3: fila do inicial na tela

**Files:**
- Modify: `src/components/journey-panel.tsx`

**Interfaces:**
- Consumes: `JOURNEY_STARTERS`, `selectStarter`, `teamIdsForBattle(id, starterId)`

- [ ] **Step 1: Mostrar a fila e travar o Blue sem inicial**

Quando `selection.gameId` existe, a fila **Meu inicial** fica entre **Jogo** e **Onde eu estou**. Três botões, rótulos Bulbasaur, Charmander e Squirtle. `aria-pressed` segue `selection.starterId`.

No clique de uma luta do Blue sem `starterId`, a função volta sem chamar `onApplyBattle`. O botão permanece clicável para o leitor de tela, com `detail` igual a `Escolha o inicial`. Com inicial, o clique grava `selectBattle` preservando `starterId` e aplica `pokemonFromIds(teamIdsForBattle(id, starterId))`.

- [ ] **Step 2: Conferir no navegador**

Com FireRed, sem inicial, o Blue de Cerulean não troca a equipe vermelha. Depois de Charmander, a equipe fica Pidgeotto, Abra, Rattata e Squirtle, nessa ordem, e o marco fica **Até Cerulean**. LeafGreen conserva os dois. No modo complementar a fila do inicial continua e **Contra quem** some. No celular de 390 px a fila quebra em linha e o botão do Blue cabe na tela.

- [ ] **Step 3: Commit**

```bash
git add src/components/journey-panel.tsx
git commit -m "feat: escolher o inicial antes da luta do Blue"
```

---

### Task 4: documentar o corte do Blue

**Files:**
- Modify: `AGENTS.md` na RN16 e em **Próximos marcos da jornada**

- [ ] **Step 1: Acrescentar o parágrafo**

A RN16 ganha: o jogador escolhe Bulbasaur, Charmander ou Squirtle. Sem essa escolha, o Blue não preenche a equipe. As oito lutas usam os times da tabela deste plano e ligam os marcos da tabela de marcos. O laboratório não libera espécie. Os iniciais continuam fora do ranking do jogador.

A seção de próximos marcos passa a dizer que falta a lista das ilhas Four a Seven e a volta à Liga.

- [ ] **Step 2: Commit**

```bash
git add AGENTS.md
git commit -m "docs: documentar as lutas do Blue"
```

Abrir o pull request desse corte. Não misturar com a revanche.

---

### Task 5: ilhas Four a Seven

**Files:**
- Modify: `src/features/journey/journey.ts`
- Test: `src/features/journey/journey.test.ts`
- Modify: `AGENTS.md`

**Interfaces:**
- Produces: marco `sevii`, `SEVII_FIRERED_IDS`, `SEVII_LEAFGREEN_IDS`
- Consumes: `MT_EMBER_FIRERED_IDS` e `MT_EMBER_LEAFGREEN_IDS` como base

Não há luta nova.

- [ ] **Step 1: Transcrever os encontros para o teste, antes do código**

Fonte: as páginas de localização de Bulbapedia das áreas que o Rainbow Pass abre, depois do Ruby. São Icefall Cave, Four Island e as casas ao redor, Five Island com Water Labyrinth, Resort Gorgeous, Memorial Pillar e Lost Cave, Six Island com Water Path, Ruin Valley, Dotted Hole, Pattern Bush, Green Path e Outcast Island, Seven Island com Canyon Entrance, Sevault Canyon e Tanoby Ruins.

Regras, as mesmas dos marcos anteriores:

- Entra grama, caverna e Rock Smash, mais evolução por nível.
- Pedra entra se a loja de Celadon já vende essa pedra, ou se a pedra está no chão dessa viagem.
- Versão exclusiva fica só na versão dela.
- Ficam de fora pesca, troca, lendário, evento e o inicial.
- O Moltres continua de fora. Mewtwo, na Cerulean Cave, fica de fora deste marco: a caverna abre depois da volta às ilhas e é outro corte.

O teste nomeia cada id que entra e cada id fácil de confundir que fica de fora, no estilo de `MT_EMBER_IN` e `MT_EMBER_OUT`. Só então o código copia esses ids.

- [ ] **Step 2: Implementar o marco `sevii`**

`label: "Até as ilhas Four a Seven"`. As duas listas são a do Mt. Ember mais os ids do teste. `parseCheckpoint` aceita `"sevii"`.

- [ ] **Step 3: Rodar e ver passar**

Run: `npm test`

- [ ] **Step 4: Commit e pull request próprios**

```bash
git commit -m "feat: adicionar as ilhas Four a Seven"
```

---

### Task 6: volta à Liga

**Files:**
- Modify: `src/features/journey/journey.ts`
- Test: `src/features/journey/journey.test.ts`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: marco `sevii`, `JourneyStarterId`, fotos já gravadas de Lorelei, Bruno, Agatha, Lance e Blue
- Produces: `lorelei-rematch`, `bruno-rematch`, `agatha-rematch`, `lance-rematch`, `blue-rematch`

- [ ] **Step 1: Escrever os testes que falham**

```typescript
test("a volta da Lorelei troca o Slowbro pelo Piloswine e liga as ilhas", () => {
  assert.deepEqual(teamIdsForBattle("lorelei-rematch"), [87, 91, 221, 124, 131]);
  assert.equal(selectBattle("lorelei-rematch", "leafgreen").checkpointId, "sevii");
});

test("a volta do Bruno repete Steelix", () => {
  assert.deepEqual([...teamIdsForBattle("bruno-rematch")!], [208, 107, 106, 208, 68]);
});

test("a volta da Agatha troca o Golbat pelo Crobat e inclui Misdreavus", () => {
  assert.deepEqual([...teamIdsForBattle("agatha-rematch")!], [94, 169, 200, 24, 94]);
});

test("a volta do Lance repete Dragonite e inclui Kingdra", () => {
  assert.deepEqual([...teamIdsForBattle("lance-rematch")!], [130, 149, 230, 142, 149]);
});

test("a volta do campeão depende do inicial", () => {
  assert.deepEqual(teamIdsForBattle("blue-rematch", "bulbasaur"), [214, 65, 248, 103, 130, 6]);
  assert.deepEqual(teamIdsForBattle("blue-rematch", "charmander"), [214, 65, 248, 59, 103, 9]);
  assert.deepEqual(teamIdsForBattle("blue-rematch", "squirtle"), [214, 65, 248, 130, 59, 3]);
  assert.equal(teamIdsForBattle("blue-rematch", null), null);
  assert.equal(selectBattle("blue-rematch", "firered").checkpointId, "sevii");
});
```

- [ ] **Step 2: Implementar**

Os quatro times da Elite Four ficam em `teamIds` direto, como o Blaine. O Blue da volta entra em `BLUE_TEAMS`. `detail` de cada um é `Liga Pokémon · volta`. A foto reusa `/journey/lorelei.png`, `/journey/bruno.png`, `/journey/agatha.png`, `/journey/lance.png` e `/journey/blue.png`.

- [ ] **Step 3: Rodar, conferir na tela e commitar**

Run: `npm test`

Na tela, a volta da Lorelei mostra Dewgong, Cloyster, Piloswine, Jynx e Lapras, marca **Até as ilhas Four a Seven** e não apaga o inicial. A volta do Blue com Squirtle termina em Venusaur.

```bash
git commit -m "feat: adicionar a volta à Liga"
```

Pull request próprio.

---

## Self-review

- As nove lutas do Blue e as quatro da volta da Elite Four têm time e marco neste arquivo.
- Não há revancha de ginásio, porque o jogo não tem.
- O laboratório não finge uma Pokédex.
- A lista das ilhas não foi inventada: a Task 5 só grava o id depois do teste transcrito.
- `teamIdsForBattle` com um argumento continua valendo para as lutas que já existem.
