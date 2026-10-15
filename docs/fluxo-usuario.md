# Fluxo do usuário - SAD Pokémon

Descreve o caminho do usuário no app, do login até o resultado da recomendação.

## Diagrama

```mermaid
flowchart LR
    subgraph acesso ["Acesso"]
        start(["Abrir o app"])
        logged{"Já logado?"}
        login["Login com Google"]
        hasTrainer{"Já escolheu treinador?"}
    end

    trainer["Escolher treinador (sprite)"]
    saveTrainer["Salvar treinador no perfil"]
    mode{"Qual modo?"}

    subgraph montagem ["Montagem"]
        teamPick["Escolher 1 a 5 Pokémon do time"]
        oppPick["Escolher 1 a 6 Pokémon do oponente"]
        myTeam["Informar meu time (opcional)"]
    end

    weights["Ajustar pesos (sliders)"]

    subgraph resultado ["Resultado"]
        engine["Motor de decisão calcula o ranking"]
        result["Top 5 com sprite, score e justificativa"]
        next{"Próximo passo?"}
        full(["Time completo de 6"])
    end

    start --> logged
    logged -->|"Não"| login
    logged -->|"Sim"| hasTrainer
    login --> hasTrainer
    hasTrainer -->|"Não (primeiro acesso)"| trainer
    hasTrainer -->|"Sim"| mode
    trainer --> saveTrainer
    saveTrainer --> mode
    mode -->|"Completar time"| teamPick
    mode -->|"Montar time contra"| oppPick
    oppPick --> myTeam
    teamPick --> weights
    myTeam --> weights
    weights --> engine
    engine --> result
    result --> next
    next -->|"Ver time sugerido"| full
    next -->|"Mudar pesos"| weights

    style acesso fill:#C2E5FF,stroke:#3DADFF
    style montagem fill:#FFECBD,stroke:#FFC943
    style resultado fill:#CDF4D3,stroke:#66D575
    style trainer fill:#DCCCFF,stroke:#874FFF
    style saveTrainer fill:#DCCCFF,stroke:#874FFF
```

## Passo a passo

### 1. Acesso

1. O usuário abre o app.
2. Se **não estiver logado**, faz login com a conta Google.
3. Com a sessão ativa, o sistema verifica se ele **já escolheu um treinador**.

### 2. Escolha e troca de treinador

- No primeiro acesso, o usuário visualiza o catálogo com os cards completos e escolhe um treinador oficial para iniciar.
- O treinador escolhido é **salvo no perfil** e persiste entre dispositivos.
- A qualquer momento durante o uso da arena, o usuário pode clicar em **TROCAR TREINADOR** no menu START para abrir o modal do catálogo, selecionar outro avatar e atualizar seu perfil imediatamente.

### 3. Escolha do modo

O usuário escolhe uma das duas opções:

| Modo                                | O que o usuário faz                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| **Completar time** (`complement`)   | Escolhe de 1 a 5 Pokémon do próprio time (padrão: 3).                          |
| **Montar time contra** (`opponent`) | Escolhe de 1 a 6 Pokémon do oponente e, opcionalmente, informa o próprio time. |

### 4. Ajuste dos pesos

- Sliders de ataque, defesa, stats base e penalidade de redundância.
- O ranking é recalculado ao mexer nos sliders, sem recarregar a página.

### 5. Resultado

- O motor de decisão calcula o ranking com as regras de tipos.
- A tela mostra o **top 5**, cada candidato com sprite, score, componentes e justificativa.
- Depois o usuário escolhe:
  - **Ver time sugerido:** time completo de 6 Pokémon (algoritmo guloso).
  - **Mudar pesos:** volta ao passo 4 e recalcula.

## Regras do fluxo

- O login com Google é obrigatório para usar o app.
- A escolha inicial de treinador acontece no primeiro acesso, podendo ser trocada a qualquer momento via menu START.
- Os dois modos convergem na etapa de pesos e no resultado.
- Toda recomendação traz pelo menos 3 justificativas (regra RN10 do projeto).

## Dados que precisam ser guardados por usuário

| Dado                          | Uso                                             |
| ----------------------------- | ----------------------------------------------- |
| Identificador da conta Google | Reconhecer o usuário nos acessos seguintes      |
| Treinador escolhido           | Avatar, frases e sprite do treinador na arena   |

## Decisões de produto (treinador)

- **Persistência:** campo `trainer` no usuário (PostgreSQL via Prisma), sincronizado entre aparelhos.
- **Catálogo:** Red, Blue, Leaf, Ethan, Lyra, Brendan, May, Lucas, Dawn, Cynthia, N e Leon — PNGs do Pokémon Showdown em `public/trainers/` (um quadro de 80×80 cada).
- **Troca de treinador:** permitida a qualquer momento através do menu START ("TROCAR TREINADOR"), refletindo a mudança no cabeçalho em tempo real após confirmação.

## Pontos em aberto

- **Nome do projeto:** a definir.
