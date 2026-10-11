# CRUD do time na arena

O editor do time continua na arena. A gaveta só guarda e recupera o time aliado. A equipe inimiga segue só na análise.

## Contexto

Hoje, Salvar, Salvar como e Times abrem o mesmo painel e empurram a arena. O modal de busca fecha a cada Pokémon. Um slot ocupado não se troca nem muda de ordem. Trocar de time salvo, com alteração pendente, só oferece descartar.

Este documento descreve o arranjo aprovado: barra no card azul, gaveta por cima da arena e gestos direto no slot.

## Fora deste trabalho

- Gravar a equipe inimiga.
- Gravação automática.
- Arrastar para reordenar.
- Renomear ou duplicar pela gaveta.
- Action nova, campo novo ou mudança de fórmula de recomendação.
- Aviso ao sair da conta. Alteração não gravada se perde no logout.

## Estados da barra

A barra fica no card azul, acima dos slots. No celular as ações quebram linha e continuam nesse card.

| Estado | Quando | Texto |
| --- | --- | --- |
| `empty` | Sem time aberto e 0 Pokémon | VAZIO |
| `unsaved` | Sem time aberto e ao menos 1 Pokémon | NÃO GRAVADO |
| `saved` | Time aberto e a ordem dos ids é a gravada | SALVO |
| `dirty` | Time aberto e a ordem dos ids diferiu | ALTERADO |

O nome do time aberto é clicável. Enter grava com a action de renomear que já existe. Esc restaura o nome anterior. Sem time aberto, o lugar do nome mostra SEM NOME e não edita. O nome desse caso entra pelo diálogo de Salvar.

Botões:

- **Salvar.** Ligado quando o estado é `unsaved` ou `dirty` e há 1 a 6 Pokémon. Com time aberto, atualiza esse time. Sem time aberto, abre o diálogo de nome e cria. Com 0 Pokémon fica desligado, e a barra mostra "Mínimo de 1 Pokémon para gravar."
- **Salvar cópia.** Ligado com 1 a 6 Pokémon, inclusive com o time já salvo. Pede um nome, cria outro time com o elenco atual e passa a editar essa cópia. O time anterior permanece como estava gravado.
- **Novo.** Ligado quando há Pokémon na arena ou um time aberto. Esvazia a arena e solta o time aberto. Se o estado for `unsaved` ou `dirty`, passa antes pelo aviso de saída.

## Aviso de saída

O mesmo aviso serve para Novo e para Abrir na gaveta. O texto da confirmação muda com o destino: "Salvar e começar" ou "Salvar e abrir".

| Situação | Ações |
| --- | --- |
| `saved` ou `empty` | Sem aviso. A ação segue. |
| `unsaved` ou `dirty`, com 1 a 6 Pokémon | Salvar e seguir, descartar e seguir, cancelar. |
| `dirty` com 0 Pokémon | Restaurar, cancelar. |
| `unsaved` fora de 1 a 6 | Descartar e seguir, cancelar. |

Significado:

- **Salvar e seguir.** Com time aberto, atualiza e depois executa Novo ou Abrir. Sem time aberto, o diálogo de nome abre por cima. Gravar com sucesso executa a ação. Cancelar o nome volta ao aviso, com a arena intacta. Se a gravação falhar, o aviso continua aberto e mostra o erro. A arena não troca de time.
- **Descartar e seguir.** Abandona a alteração e executa a ação. Novo esvazia a arena e solta o time. Abrir carrega o time escolhido. A cópia gravada no servidor do time anterior fica como estava.
- **Restaurar.** Devolve o elenco gravado para a arena, mantém o time aberto e não executa Novo nem Abrir.
- **Cancelar.** Fecha o aviso e não muda nada.

## Gaveta

O botão Times do cabeçalho abre a gaveta por cima da arena. Abaixo de `lg`, ela ocupa a tela. De `lg` para cima, é um painel fixo à direita, com cerca de 360px, e um fundo escuro atrás. Clique no fundo, Escape ou Fechar encerram. O foco entra na gaveta ao abrir e volta ao botão Times ao fechar.

Cada card mostra o nome, os sprites na ordem gravada e a contagem. O time aberto leva a marca ABERTO. As ações do card são Abrir e Apagar.

- **Abrir** o time já aberto só fecha a gaveta e mantém o elenco da arena, inclusive alteração não gravada. Abrir outro, com arena `unsaved` ou `dirty`, usa o aviso de saída. Resolvido o aviso, o carregamento usa o caminho atual de aplicar um time salvo: o elenco entra na ordem gravada e a equipe inimiga não muda.
- **Apagar** pede confirmação no próprio card, com Apagar e Cancelar. Se o time apagado é o aberto, a arena conserva os Pokémon, o vínculo some e o estado passa a `unsaved` quando ainda há Pokémon, ou `empty` quando não há.

A lista recarrega ao abrir a gaveta. O teto continua em 12 times.

## Slots e busca

Os dois grids, aliado e inimigo, usam o mesmo slot. Só o grid aliado tem barra e gaveta.

- Slot vazio abre a busca no modo adicionar. O modal permanece até Fechar. Cada escolha entra no próximo espaço livre desse grid.
- Toque no Pokémon abre a busca no modo trocar aquele índice. A escolha substitui só esse lugar e o modal fecha.
- Quem já está no grid alvo continua visível, com a marca NO TIME, e o controle não seleciona.
- A lixeira tira o Pokémon e fecha o buraco. A ordem dos demais permanece.
- A seta anterior troca com o vizinho de antes. A seta seguinte troca com o de depois. A primeira posição não oferece anterior. A última ocupada não oferece seguinte.

A ordem faz parte do estado `saved` ou `dirty` e é a ordem gravada.

## Decisão

Avançar para a decisão não grava. A análise usa o elenco da tela. Ao voltar, a arena mostra esse elenco, inclusive o Pokémon incluído pela recomendação, e recalcula o estado contra os ids gravados. O time aberto permanece.

## Erros

As mensagens continuam as que as actions já devolvem.

- "Nome inválido." e "Já existe um time com esse nome." aparecem sob o campo de nome que estava em edição: a barra, no renomear, ou o diálogo de nome.
- "Limite de 12 times." aparece no diálogo de nome, que é o único caminho de criação.
- "Time não encontrado." e "Não autenticado." aparecem na barra, quando a ação saiu dela, ou no card da gaveta, quando saiu de Abrir ou Apagar. A lista recarrega em seguida.
- "Time inválido." aparece no mesmo lugar da ação, se o servidor recusar o elenco.

Enquanto uma action está em andamento, os botões dela ficam desligados. O nome passa por `validateTeamName` antes do envio. Nome repetido e limite de 12 continuam decididos no servidor.

## Peças

`TeamBuilderArena` segue dona do elenco aliado, do elenco inimigo, do time aberto e das actions já existentes (`listTeams`, `createTeam`, `updateTeam`, `renameTeam`, `deleteTeam`). Nenhuma action nova.

| Peça | Responsabilidade |
| --- | --- |
| `src/features/teams/editor.ts` | Estado, permissão de gravar, escolhas do aviso e troca com o vizinho. Funções puras, sem I/O. |
| `src/components/team-save-bar.tsx` | Nome, estado e Salvar, Salvar cópia e Novo. |
| `src/components/team-leave-dialog.tsx` | Aviso de saída. |
| `src/components/team-name-dialog.tsx` | Pedido de nome para criar. |
| `src/components/saved-teams-drawer.tsx` | Gaveta. Substitui `saved-teams-panel.tsx`, que sai do uso. |
| `src/components/team-slot.tsx` | Slot ocupado ou vazio, compartilhado pelos dois grids. |
| `src/components/pokemon-search-modal.tsx` | Modos adicionar e trocar. Quem já está no grid permanece visível e desligado. |

O diálogo de nome recebe título, erro, ocupado, confirmar e cancelar. O aviso de saída recebe o destino (`new` ou `open`), as escolhas, o erro, o ocupado e os callbacks de cada escolha.

## Funções puras

```ts
type TeamEditorStatus = "empty" | "unsaved" | "saved" | "dirty";

function teamStatus(
  savedIds: readonly number[] | null,
  allyIds: readonly number[],
): TeamEditorStatus;

function canSave(count: number): boolean;

type LeaveChoice =
  | "save-and-continue"
  | "discard-and-continue"
  | "restore"
  | "cancel";

function leaveChoices(
  status: TeamEditorStatus,
  allyCount: number,
): LeaveChoice[];

function swapNeighbor(
  ids: readonly number[],
  index: number,
  direction: "previous" | "next",
): number[];
```

`teamStatus` devolve `empty` quando `savedIds` é `null` e a arena está vazia, `unsaved` quando `savedIds` é `null` e há ids, `saved` quando `samePokemonIds` confere, e `dirty` no restante.

`canSave` é verdadeiro só para contagem de 1 a 6.

`leaveChoices` devolve lista vazia para `saved` e `empty`. Com `canSave`, devolve salvar e seguir, descartar e seguir, e cancelar. Com `dirty` e contagem fora de 1 a 6, devolve restaurar e cancelar. Com `unsaved` e contagem fora de 1 a 6, devolve descartar e seguir, e cancelar.

`swapNeighbor` devolve sempre uma cópia. Índice fora do array, ou vizinho inexistente, devolve uma cópia com os mesmos ids na mesma ordem. Nos demais casos, troca o índice com o vizinho.

## Testes

Os testes atuais de nome, ids, ordem e limite de 12 permanecem. O arquivo novo `src/features/teams/editor.test.ts` usa `node:test`, ao lado do módulo puro, e cobre:

- os quatro estados, inclusive ordem diferente com os mesmos ids
- `canSave` em 0, 1, 6 e 7
- aviso ausente em `saved` e `empty`
- as três escolhas com elenco válido
- restaurar quando `dirty` e a contagem é 0
- troca com o vizinho anterior e seguinte
- pontas sem vizinho, que devolvem uma cópia com a mesma ordem

Gaveta, modal que permanece aberto e toque no celular ficam na verificação manual:

- adicionar vários Pokémon sem o modal fechar
- trocar um slot e ver o modal fechar
- reordenar com as setas e gravar nessa ordem
- Salvar, Salvar cópia e Novo com o aviso
- apagar o time aberto e ver o elenco permanecer como não gravado
- gaveta em tela cheia no celular e à direita no desktop
