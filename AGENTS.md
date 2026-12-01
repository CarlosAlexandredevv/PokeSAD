# AGENTS.md

Guia para agentes de código (e para a equipe) trabalharem neste projeto.

## Visão geral

Sistema de Apoio à Decisão (SAD) para o PetProject da faculdade. Nome do projeto: **a definir** (sugestões: TeamDex, Dexcisão, CounterDex).

**Decisão apoiada:** qual Pokémon escolher para completar o time de um treinador, de forma livre (modo _complementar_) ou para enfrentar um oponente (modo _oponente_).

O sistema cruza dados da PokéAPI com as regras de tipos do universo Pokémon e devolve um ranking com justificativa. A decisão final é do usuário.

## Stack

- Next.js (App Router) + TypeScript
- Mutações de dados do usuário: Server Actions em `src/actions/<feature>/<ação>.ts` (ex.: `src/actions/trainer/choose.ts`). Tratar a action como entrada não confiável: sessão, validação e retorno só do que a UI precisa.
- Route Handlers (`app/api/*`) só quando o cliente é HTTP de fora do app (auth do Better Auth) ou o contrato já é uma rota (recomendação, PokéAPI interna).
- Fonte de dados: PokéAPI (https://pokeapi.co), pública e sem chave
- IA: opcional, apenas para reescrever a justificativa (nunca decide o ranking)

## Comandos

> Ajustar conforme o `package.json` real do projeto.

```bash
npm install           # instala dependências
npm run dev           # servidor de desenvolvimento
npm run build         # build de produção
npm run lint          # lint
npm test              # testes do motor de decisão
npx tsx scripts/build-pool.ts   # gera data/pool.json a partir da PokéAPI
npx tsx scripts/build-evolutions.ts   # gera data/evolved.json a partir da PokéAPI
```

## Estrutura de pastas

```
src/
  app/
    page.tsx                página principal (renderiza PokesadApp)
    layout.tsx              layout raiz com ThemeProvider
    globals.css             tokens de tema claro/escuro e estilos retrô
    api/auth/[...all]/      Better Auth route handler
  actions/                  Server Actions de mutação do usuário
    trainer/choose.ts       escolha/troca de treinador
    team/*.ts               criação, edição, exclusão e listagem de times
    box/*.ts                leitura e toggle de Pokémon na box (PC de Bill)
    user/theme.ts           persistência do tema do usuário
  components/               componentes de UI da aplicação
    pokesad-app.tsx         container principal e orquestração de telas
    team-builder-arena.tsx  arena de montagem de time (aliado e oponente)
    recommendation-view.tsx visualização do ranking com filtros e sliders
    trainer-picker.tsx      modal e ficha técnica de escolha de treinador
    box-pc.tsx              PC de Bill com box e filtros
    saved-teams-modal.tsx   gerenciamento de times salvos
    pokemon-search-modal.tsx modal de busca de Pokémon
    retro-nav-menu.tsx      menu START retrô
    ui/ e ui/8bit/          componentes base (Button, Card, Badge, Dialogs...)
  features/
    engine/                 motor de decisão (funções puras)
      typeChart.ts          mult(tipoAtacante, tiposDefensor)
      scoring.ts            s(m), ataque, defesa, stats, redundância
      recommend.ts          ranking, desempate, getRecommendations()
      explain.ts            justificativas geradas por regras
      swap.ts               diagnóstico 6/6 (elo mais fraco) e sugestão de substituição
    pokemon/                pool em cache, cores de tipo, gerações, randomizer
    audio/                  sintetizador de BGM retrô e efeitos sonoros
    trainers/               catálogo de treinadores (sprites, frases, insígnias)
    teams/                  validação, tipos e links compartilháveis
    box/                    validação da box do usuário
  lib/                      auth (Better Auth), prisma, theme, utils
data/pool.json              pool compilado da Pokédex (id, nome, tipos, stats, sprites)
data/evolved.json          ids das espécies que já são evolução de outra
scripts/build-pool.ts       gera data/pool.json a partir da PokéAPI
scripts/build-evolutions.ts gera data/evolved.json a partir da PokéAPI
```

## Modos de uso

| Modo         | Entrada                                           | Saída                                                                     |
| ------------ | ------------------------------------------------- | ------------------------------------------------------------------------- |
| `complement` | Time com 1 a 5 Pokémon (padrão: 3)                | Top 15 candidatos para a próxima vaga e, opcionalmente, time completo de 6 |
| `opponent`   | 1 a 6 Pokémon do oponente + time opcional (0 a 5) | Top 15 que acertam o oponente com vantagem e resistem aos tipos dele       |

## Regras de negócio

- **RN01** Time do usuário: 1 a 5 Pokémon (padrão 3). Com o recomendado, nunca passa de 6.
- **RN02** Sem Pokémon repetido no time; candidatos que já estão no time são excluídos do ranking.
- **RN03** Modo oponente: oponente com 1 a 6 Pokémon; time do usuário opcional.
- **RN04** Cada Pokémon tem 1 ou 2 tipos, vindos da PokéAPI. A tabela de tipos (18 tipos) também.
- **RN05** Multiplicador de um ataque = produto dos multiplicadores contra cada tipo do defensor (0, 0,5, 1 ou 2 por tipo). Resultados possíveis: 0, 0,25, 0,5, 1, 2, 4.
- **RN06** O ataque de um Pokémon é representado pelos seus próprios tipos. Movimentos, habilidades e itens não entram.
- **RN07** Critérios: ataque, defesa, stats base e redundância. Os três primeiros têm peso ajustável (0 a 10), normalizados para somar 1.
- **RN08** Redundância é penalidade (peso de 0 a 0,30, padrão 0,20) para quem repete tipos do time.
- **RN09** Desempate: maior BST (soma dos stats base); depois menor número na Pokédex.
- **RN10** Toda recomendação traz score, componentes e **pelo menos 3 justificativas** em texto.
- **RN11** A IA só reescreve a justificativa; não altera o ranking. O sistema funciona sem ela.
- **RN12** Resultado determinístico: mesma entrada e mesmos pesos geram o mesmo ranking.
- **RN13** Pool de candidatos: todas as espécies da Pokédex nacional (ids 1 até o total de `pokemon-species` na PokéAPI). Formas alternativas ficam de fora.
- **RN14** No time azul, o sorteio aleatório aceita o filtro **DA BOX**. Desligado, a fonte é a Pokédex. Ligado, a fonte é a interseção da box com o pool. A escolha fica em `localStorage` na chave `pokesad-random-box` (`"on"` ou `"off"`) e começa desligada. O time vermelho continua na Pokédex inteira. Box vazia, ou box já toda no time sem substituir, não altera o time e avisa.
- **RN15** Com o time aliado completo (6 Pokémon), o motor avalia cada membro em Leave-One-Out sobre os outros 5 usando a mesma fórmula do modo ativo e pesos atuais, aponta automaticamente o elo mais fraco (menor score; desempate: menor BST, depois maior ID) e permite ao usuário escolher qualquer membro para simular trocas 1-por-1. Os 6 membros atuais ficam excluídos do ranking de substitutos (`RN02`), e cada sugestão informa o delta de score e o impacto real 6-vs-6 (incluindo cobertura perdida). O delta é a variação da soma dos scores leave-one-out dos 6 membros. A sugestão só é melhoria quando essa soma sobe. Subir o score da vaga e derrubar o restante fica com delta negativo e não lidera o ranking. Cada troca aceita como melhoria aumenta essa soma, e sem soma maior a decisão para. O diagnóstico destaca o elo mais fraco e deixa o time como está. A lista de substitutos e o botão de trocar só aparecem depois que o usuário escolhe um membro. Trocar fecha a lista.
- **RN16** A jornada é opcional. Sem jogo escolhido, o pool de candidatos continua a Pokédex nacional (`RN13`), respeitando região e box. Os jogos são FireRed e LeafGreen. Com um marco escolhido, o pool da recomendação e da troca é a interseção desse marco com os filtros já ativos. Uma escolha antiga salva como os dois juntos volta como FireRed. Trocar de uma versão para a outra conserva o marco e a luta. O marco **Até a Floresta de Viridian** é igual nas duas: grama das rotas 1, 2 e 22 e da floresta, mais evolução por nível. Pedra, troca, pesca, surfe e os iniciais ficam de fora. O marco **Até Cerulean** soma a grama da Rota 3, do Monte Moon, da Rota 4 e das Rotas 24 e 25, mais evolução por nível e por Pedra da Lua. Nas duas versões entram as linhas de Nidoran, Jigglypuff, Clefairy, Zubat, Paras, Abra e Geodude até Graveler, e o Magikarp comprado no Centro Pokémon. FireRed acrescenta Ekans até Arbok e Oddish até Gloom. LeafGreen acrescenta Sandshrew até Sandslash e Bellsprout até Weepinbell. Nesse marco continuam de fora pesca, surfe, troca, as pedras que ainda não estão à venda, amizade, Golem, Alakazam, Crobat e Gyarados. O Magikarp comprado entra; o Gyarados não, para um Magikarp recém-comprado não ocupar o ranking. Brock preenche Geodude e Onix e liga a floresta. Misty preenche Staryu e Starmie e liga Cerulean. O marco **Até Vermilion** soma a grama das Rotas 5, 6 e 11 e da Caverna do Diglett, mais evolução por nível, e o Farfetch'd trocado por um Spearow em Vermilion. Entram Meowth até Persian, Drowzee até Hypno e Diglett até Dugtrio, nas duas versões. A Rota 9, a Rota 10 e o Rock Tunnel ficam para o marco seguinte, então Voltorb e Raichu ainda não entram na lista: a Pedra do Trovão só aparece depois. Lt. Surge preenche Voltorb, Pikachu e Raichu e liga Vermilion. O marco **Até Celadon** soma a grama das Rotas 9, 10, 8 e 7, do Rock Tunnel e da grama das Rotas 12 e 16 antes do Snorlax, mais evolução por nível. A loja de Celadon vende as pedras, então entra o Raichu, e o Eevee da mansão pode virar Vaporeon, Jolteon ou Flareon. FireRed acrescenta Growlithe até Arcanine e Vileplume. LeafGreen acrescenta Vulpix até Ninetales e Victreebel. Também entram Voltorb até Electrode, Machop até Machoke, Onix, Venonat até Venomoth e Doduo até Dodrio. Ficam de fora a Torre Pokémon, o Game Corner, o Snorlax, o Tangela, troca, pesca e surfe. Erika preenche Victreebel, Tangela e Vileplume e liga Celadon. O marco **Até Fuchsia** soma a Torre Pokémon, o Snorlax acordado com a Poké Flauta, as Rotas 13, 14 e 15 e a estrada de ciclismo. Entram Gastly até Haunter, Cubone até Marowak, Ditto e Snorlax. O Safari, a troca do Lickitung, a Mansão Pokémon, pesca e surfe ficam de fora, então Koffing, Muk e Weezing ainda não entram na lista. Koga preenche Koffing, Muk, Koffing e Weezing e liga Fuchsia. A equipe inimiga pode repetir a espécie. O marco **Até Saffron** abre o Surfe nas águas já visitadas, depois da Insígnia da Alma. Entram Tentacool até Tentacruel, Koffing até Weezing, o Mr. Mime trocado na Rota 2 por um Abra e o Lapras da Silph Co., que precisa ser liberada antes do ginásio. FireRed acrescenta Psyduck até Golduck. LeafGreen acrescenta Slowpoke até Slowbro. Ficam de fora as Ilhas Espuma do Mar, o Dojo, a pesca e a evolução por troca, então Alakazam, Muk, Hitmonlee e Hitmonchan não entram na lista. Sabrina preenche Kadabra, Mr. Mime, Venomoth e Alakazam e liga Saffron. O marco **Até Cinnabar** soma as Rotas 19, 20 e 21, as Ilhas Espuma do Mar e a Mansão Pokémon, que guarda a chave do ginásio. Entram Seel até Dewgong, Grimer até Muk, Krabby até Kingler, Horsea até Seadra e Tangela. Ponyta e Rapidash só aparecem nas Ilhas Sevii, depois dessa luta, e ficam de fora da lista. O Articuno e os fósseis do laboratório também. Blaine preenche Growlithe, Ponyta, Rapidash e Arcanine e liga Cinnabar. O marco **Até o ginásio de Viridian** abre depois da busca da Lostelle. Entram a Zona Safari, a Kindle Road e a Berry Forest: Ponyta até Rapidash, Exeggcute até Exeggutor, Rhyhorn até Rhydon, Chansey, Kangaskhan, Tauros e Dunsparce. FireRed acrescenta Scyther. LeafGreen acrescenta Pinsir e Magmar. O interior do Mt. Ember e as ilhas Four a Seven ficam para depois da Liga. Giovanni preenche Rhyhorn, Dugtrio, Nidoqueen, Nidoking e outro Rhyhorn e liga esse marco. O marco **Até a Liga** soma a Rota 22, a Rota 23 e a Rota da Vitória. As espécies selvagens desse caminho já estavam no marco anterior, então a lista não cresce. Ficam de fora troca, pesca, fósseis, o Dojo e os lendários, então Machamp, Gengar, Cloyster, Jynx, Gyarados, Aerodactyl, Dragonair, Dragonite, Hitmonlee e Hitmonchan continuam fora da lista do jogador. Lorelei preenche Dewgong, Cloyster, Slowbro, Jynx e Lapras. Bruno preenche Onix, Hitmonchan, Hitmonlee, Onix e Machamp. Agatha preenche Gengar, Golbat, Haunter, Arbok e Gengar. Lance preenche Gyarados, Dragonair, Dragonair, Aerodactyl e Dragonite. As quatro lutas são a primeira vez na Liga e valem para as duas versões. A revancha e o rival Blue ficam de fora. O marco **Até o interior do Mt. Ember** abre depois da Liga, quando a Equipe Rocket libera o caminho do Ruby. Entram Slugma até Magcargo, nas duas versões. O Moltres do cume continua de fora. As ilhas Four a Seven ficam para o passe seguinte. O jogador escolhe Bulbasaur, Charmander ou Squirtle. Sem essa escolha, o Blue não preenche a equipe. O Blue usa a linha que tem vantagem sobre o inicial. São oito lutas: laboratório do Oak, Rota 22, Cerulean, S.S. Anne, Torre Pokémon, Silph Co., Rota 22 a caminho da Liga e a final. Na tela elas ficam num acordeão: fechado, o título é a luta escolhida ou, sem escolha, a primeira. O laboratório não libera espécie. As outras ligam os marcos que já existem. Os iniciais continuam fora do ranking do jogador. O time do usuário continua sem repetição (`RN02`). Cada luta vale para as duas versões, ativa o modo oponente e mostra a foto do líder. A escolha fica em `localStorage` na chave `pokesad-journey` e começa desligada (`"off"`). Se o marco não deixar candidato, a tela avisa e não altera o time. **Contra quem** só aparece no modo oponente. No complementar ficam o jogo e o marco. **Nenhum** desliga o filtro e deixa o time vermelho como está.
- **RN17** O filtro **Sem evoluções** começa desligado. Ligado, a recomendação, a troca, a busca e a box ficam só com a primeira forma de cada linha: quem não é evolução de outro Pokémon. Charmander entra; Charmeleon e Charizard saem. Tauros entra, porque não é evolução de ninguém. Pikachu sai, porque evolui de Pichu. A cadeia é a nacional. A escolha fica em `localStorage` na chave `pokesad-no-evolution` (`"on"` ou `"off"`) e vale ao mesmo tempo no ranking, na busca e na box. O sorteio aleatório não usa esse filtro. O ranking continua determinístico (`RN12`). Se não sobrar candidato, a tela avisa e não altera o time. O card de região e o card da jornada abrem e fecham. Fechados, mostram a escolha atual. Contra quem e o Blue abrem por dentro: o título é a luta escolhida ou, sem escolha, a primeira opção.
- **RN18** Sem sessão Google, **Entrar como convidado** grava `localStorage` `pokesad-guest` e libera treinador, arena, ranking, box e times salvos neste navegador. O objeto guarda `trainer`, `boxIds` e times com `id` local, nome e ids. Box e times obedecem aos limites já existentes: 300 na box, 12 times, nome único de 1 a 24 caracteres, 1 a 6 Pokémon sem repetir. O time da arena continua em memória. **Sair** apaga a chave e volta ao login. A batalha online exige sessão e, no convidado, não abre o lobby. Com sessão Google e a chave ainda presente, o cliente envia o objeto uma vez. A box da conta permanece e recebe os ids locais novos até 300. Os times da conta permanecem. Time local com o mesmo nome e o mesmo elenco, ou já gravado como `Nome (n)`, não é criado de novo. Nome ocupado por outro elenco vira `Nome (2)` se couber em 24 caracteres. O treinador da conta permanece se já existir. A chave some só depois da resposta ok. Tema, jornada, filtros e o time solto na arena não entram nessa junção.

## Próximos marcos da jornada

Os oito ginásios, a primeira Elite Four, o interior do Mt. Ember e as oito lutas do Blue até a primeira final estão na jornada. O Blue depende do inicial. A fórmula não muda. **Contra quem** continua só no modo oponente.

Ficam de fora: as ilhas Four a Seven, a volta à Liga, golpe, habilidade, item e nível. Comparar Charmander, Squirtle e Bulbasaur contra Brock e Misty é outra task.

O botão do VLibras fica no canto inferior direito. No celular ele sobe acima da barra de navegação. A lixeira do oponente continua na linha de ações, com altura de toque de 44px.

## Modelo de pontuação

Função de escala do multiplicador `m`:

```
s(m) = 0                      se m = 0
s(m) = (log2(m) + 2) / 4      se m > 0
# m:    0     0,25  0,5   1     2     4
# s(m): 0,00  0,00  0,25  0,50  0,75  1,00
```

**Modo oponente**

```
ataque(c) = média, para cada alvo o, de: max entre tipos t de c de s(mult(t, tipos de o))
defesa(c) = média, para cada alvo o, de: 1 - max entre tipos u de o de s(mult(u, tipos de c))
```

**Modo complementar**

```
tipo defensor "coberto" = algum membro do time tem tipo com mult >= 2 contra ele
ataque(c) = (tipos não cobertos que c acerta com >= 2) / (tipos não cobertos)   [1 se o time cobre tudo]

fraqueza crítica = tipo atacante X em que nº de membros com mult(X, membro) >= 2
                   supera o nº dos que resistem (mult < 1)
defesa(c) = (fraquezas críticas a que c resiste, mult < 1) / (nº de fraquezas críticas)
            [sem fraquezas críticas: média dos 18 tipos X de 1 - s(mult(X, c))]
```

**Comuns**

```
stats(c)       = min(BST(c) / 600, 1)
redundancia(c) = (tipos de c já presentes no time) / (nº de tipos de c)   [0 no modo oponente sem time]

score(c) = 100 * (wA*ataque + wD*defesa + wS*stats - wR*redundancia)   # limitado a 0..100
```

Pesos padrão: `wA = 0,35`, `wD = 0,35`, `wS = 0,30`, `wR = 0,20`.

**Time completo (guloso):** calcula o ranking, adiciona o 1º ao time, recalcula e repete até 6 Pokémon.

### Casos de teste obrigatórios

Cenário: modo oponente, oponente = Charizard (Fogo/Voador), sem time, pesos padrão.

| Candidato                       | ataque | defesa | stats | score     |
| ------------------------------- | ------ | ------ | ----- | --------- |
| Golem (Pedra/Terra), BST 495    | 1,00   | 0,75   | 0,825 | **86,0**  |
| Gyarados (Água/Voador), BST 540 | 0,75   | 0,50   | 0,900 | **70,75** |

Os testes de `src/features/engine` devem reproduzir esses valores.

## Contrato do motor de recomendação

O motor de decisão roda no cliente de forma puramente funcional e determinística (através de `getRecommendations` em `src/features/engine/recommend.ts`, consumido em `src/components/recommendation-view.tsx`), sem necessidade de requisição HTTP em tempo de execução. O contrato dos parâmetros e retorno segue a tipagem:

```typescript
// Assinatura:
getRecommendations(
  pool: PokemonCandidate[],
  team: number[],                  // ids da Pokédex do time atual
  opponent: number[],              // ids do time adversário (modo "opponent")
  mode: "complement" | "opponent",
  weights: EngineWeights,          // { attack: number, defense: number, stats: number, redundancy: number }
  limit: number                    // padrão 15
): RecommendationCandidate[]

// Formato de cada candidato recomendado:
{
  pokemon: PokemonCandidate,
  score: 86.0,
  components: {
    attack: 1.0,
    defense: 0.75,
    stats: 0.825,
    redundancy: 0
  },
  reasons: [
    "Ataque super efetivo contra Charizard (x4)",
    "Resiste a Fogo e Voador",
    "Alta soma de atributos base (BST 495)"
  ]
}
```

> **Nota:** Caso seja necessária uma API HTTP externa pública no futuro, um Route Handler `POST /api/recommend` poderá expor essa mesma função `getRecommendations`.

## Dados e PokéAPI

- `GET /api/v2/type/{nome}`: `damage_relations` monta a tabela 18 x 18 (`double_damage_to` = 2, `half_damage_to` = 0,5, `no_damage_to` = 0, o resto = 1).
- `GET /api/v2/pokemon/{id}`: tipos, stats e sprites.
- `GET /api/v2/pokemon-species?limit=1`: o campo `count` define até onde o script busca as espécies base.
- **Não chamar a PokéAPI em tempo de execução para montar o ranking.** Usar `data/pool.json`, gerado por `scripts/build-pool.ts`.

### Sprites (ordem de fallback)

1. `sprites.other.showdown.front_default` (GIF animado), usado nos cards do ranking
2. `sprites.other["official-artwork"].front_default`, usado na tela de detalhes
3. `sprites.front_default`

Guardar apenas a URL no pool; não baixar os arquivos. Avatar de treinador (opcional): PNG do Pokémon Showdown, de preferência copiado para `public/trainers/`, com animação de idle em CSS (`image-rendering: pixelated`).

## Convenções de código

- TypeScript em modo estrito; sem `any` no motor de decisão.
- `src/features/engine` contém **funções puras**, sem I/O, sem `fetch`, sem acesso a `process.env`.
- Qualquer mudança em fórmula, peso padrão ou regra de negócio deve atualizar este arquivo e os testes no mesmo commit.
- Comentários e textos de interface em português do Brasil; identificadores de código em inglês.
- A interface recalcula o ranking ao mexer nos sliders, sem recarregar a página.
- Gravação no servidor (ex.: treinador escolhido) passa por Server Action chamada com `startTransition`, não por `fetch` para uma rota própria.
- Interface responsiva (utilizável no celular).

## Tema claro e escuro

Dois temas: `light` e `dark`. O padrão é **escuro**. A classe `dark` fica em `<html>` (`src/app/layout.tsx` já renderiza com ela). `ThemeProvider` (`src/components/theme-provider.tsx`) sincroniza a classe e expõe `useTheme()`.

Tokens em `src/app/globals.css`: `:root` é o claro, `.dark` é o escuro. Na interface, usar as classes semânticas (`bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground`, `bg-card`, `border-border`). Não fixar preto ou branco em superfície que deve seguir o tema.

`primary` e `foreground` **invertem**:

| Token                            | Claro                     | Escuro                    |
| -------------------------------- | ------------------------- | ------------------------- |
| `background` / `foreground`      | fundo branco, texto preto | fundo preto, texto branco |
| `primary` / `primary-foreground` | faixa preta, texto branco | faixa branca, texto preto |

Cada superfície usa o par dela. `bg-primary` pede `text-primary-foreground`. `bg-background` ou `bg-card` pede `text-foreground`. Um filho não herda contraste: dentro de um cabeçalho com `text-primary-foreground`, um botão `outline` (`bg-background`, sem cor de texto própria) fica com o texto da faixa e some. Definir `text-foreground` no controle.

A borda pixel do botão 8-bit (`src/components/ui/8bit/button.tsx`) usa `bg-foreground`. Em cima de `bg-primary` ela some nos dois temas, porque os dois tokens ficam da mesma luminosidade. Conferir o controle nos dois temas antes de encerrar uma mudança de UI. O interruptor está no menu START.

Persistência, nesta ordem: cookie e `localStorage` `pokesad-theme` para o primeiro paint; com sessão, `User.theme` (padrão `"dark"`) vence, via `getUserTheme` / `saveUserTheme` em `src/actions/user/theme.ts`. Cores de tipo do Pokémon (`TYPE_COLORS`) são paleta fixa e não seguem o tema.

## Segurança

- Chave de IA (se existir) apenas em variável de ambiente no servidor; nunca no cliente nem no repositório.
- Não versionar `.env*`.

## Fora do escopo (não implementar)

- Movimentos específicos, habilidades, itens, naturezas, níveis, EVs e IVs
- Evoluções e formas alternativas (regionais, megas, Gigantamax)
- Moveset real do oponente (ele é representado só pelos tipos)
- Mecânicas de batalha em turnos (ordem, clima, terreno, status)

Essas decisões são premissas do modelo e devem ser apresentadas assim.

## Critérios de aceite

- Com um time de 3 Pokémon, o modo complementar devolve 15 candidatos sem repetir os do time.
- Mexer em um slider reordena o ranking sem recarregar a página.
- Toda recomendação traz score, componentes e pelo menos 3 justificativas.
- Mesma entrada e mesmos pesos produzem sempre o mesmo resultado.
- O app funciona com a IA desligada.
- Recomendação em até 1 segundo com o pool em cache.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
