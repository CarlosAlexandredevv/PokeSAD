# Box do treinador e ranking restrito

Data: 2026-10-14

O usuário marca as espécies que realmente tem. A recomendação pode usar só essa lista. A arena, os modos e a fórmula de score permanecem como estão.

São duas entregas, nesta ordem. A segunda depende da lista gravada pela primeira.

## Contexto

O ranking sai de `getRecommendations` sobre a Pokédex nacional, com filtro opcional de região (`filterByRegions`) e exclusão de quem já está no time da arena. Times salvos são outra coisa: até 6 Pokémon, com nome, vários por conta (`Team`).

A box é a coleção da conta. Uma por usuário. Sem nome, sem quantidade, sem golpes.

## Decisões

- Uma box por conta, campo `pokemonIds Int[]` em `User`. Lista vazia é o padrão.
- Espécie = id da Pokédex nacional presente em `data/pool.json`. Id desconhecido é rejeitado. Id repetido entra uma vez.
- O interruptor **Minha box** fica ao lado do filtro de região. Desligado, o motor ignora a box. Ligado, os candidatos são a interseção da box com a região. Quem já está no time da arena continua de fora.
- O interruptor começa desligado. A última escolha fica em `localStorage` na chave `pokesad-box-filter` (`"on"` ou `"off"`). Não vai para o banco.
- O oponente continua vindo do dex inteiro.
- O time completo sugerido (guloso) usa o mesmo recorte de candidatos do ranking.
- Fora desta entrega: quantidade, apelido, golpes, itens, formas alternativas e mais de uma box.

## Task 1 — Cadastrar a box

### Dados e validação

Função pura nova, separada de `validatePokemonIds` (essa exige de 1 a 6 e rejeita lista vazia, o que serve ao time e não à box):

- entrada: lista de ids
- rejeita o que não for inteiro ou não existir no pool
- remove duplicata mantendo a primeira ocorrência
- lista vazia é válida
- sem teto artificial: o teto é o tamanho do pool

### Gravação

Server Actions em `src/actions/box/`, com `requireUserId`, no mesmo padrão dos times:

- `getBox`: devolve `{ pokemonIds: number[] }` da sessão
- `toggleBoxPokemon(id)`: inclui o id se falta, remove se já está; devolve a lista nova

Cada clique grava na hora. A action trata a entrada como não confiável.

### Interface

No menu START, bloco Gerenciamento, abaixo da biblioteca de times: **Minha box**, com a contagem de espécies.

Abre um painel no mesmo formato da biblioteca de times. A busca reutiliza o seletor que já existe. O clique marca ou desmarca. Espécie marcada permanece visível como marcada enquanto o painel está aberto. Fechar e abrir de novo mostra a lista que está na conta.

A arena não ganha editor de box.

### Pronto quando

O usuário marca espécies, sai e volta, e a mesma lista aparece. Outro usuário não vê essa box. Id fora do pool não entra.

## Task 2 — Ranking só da box

### Motor

`getRecommendations` ganha um argumento opcional de ids permitidos:

- omitido ou `null`: nenhum recorte de box (comportamento atual)
- lista, inclusive vazia: o pool de candidatos é a interseção dessa lista com o filtro de região, menos o time da arena

O mesmo recorte vale para o laço guloso do time completo. Score, pesos, desempate e justificativas não mudam.

### Interface

O interruptor **Minha box** fica na faixa do filtro de região, na visão de recomendação. O rótulo mostra a contagem, por exemplo `Minha box (12)`.

A box é carregada com a sessão, no mesmo momento em que os times são pré-carregados, e passada para a visão de recomendação.

Estados:

| Interruptor | Box | Região | O que a tela mostra |
| --- | --- | --- | --- |
| desligado | qualquer | qualquer | ranking atual |
| ligado | vazia | qualquer | “Sua box está vazia” e botão que abre o painel da task 1. Sem top 5 |
| ligado | com Pokémon | interseção vazia | “Nenhum Pokémon da sua box entra nesse ranking.” Vale quando a região exclui todo mundo ou quando o que sobrou já está no time da arena |
| ligado | com Pokémon | interseção com alguém | top 5 só dessa interseção |

O pedido de ranking inclui o estado do interruptor e os ids da box na chave que já dispara o recálculo, para o slider continuar recalculando sem recarregar a página.

### Pronto quando

Com o interruptor ligado, o top 5 e o time sugerido só trazem espécies da box que passam na região e que não estão no time da arena. Desligado, o resultado é o de hoje para a mesma entrada. Box vazia não produz ranking silencioso.

## Testes

Task 1: a função pura da box aceita lista vazia, descarta duplicata e rejeita id desconhecido.

Task 2: estender os testes do motor.

- lista de box com dois ids devolve só esses ids (respeitando exclusão do time aliado)
- região e box se cruzam
- lista vazia devolve ranking vazio
- argumento omitido reproduz o caso obrigatório Golem / Gyarados contra Charizard

## Ordem

1. Task 1, sozinha. A arena segue igual.
2. Task 2, em seguida. Sem a lista persistida, o interruptor não tem o que filtrar.
