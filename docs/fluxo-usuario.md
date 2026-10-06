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

### 2. Escolha do treinador (somente no primeiro acesso)

- Se ainda não escolheu, o usuário vê a lista de treinadores com sprite 2D e escolhe um.
- O treinador escolhido é **salvo no perfil**.
- Nos acessos seguintes essa etapa é pulada.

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
- A escolha de treinador acontece uma única vez por usuário (no primeiro acesso).
- Os dois modos convergem na etapa de pesos e no resultado.
- Toda recomendação traz pelo menos 3 justificativas (regra RN10 do projeto).

## Dados que precisam ser guardados por usuário

| Dado                          | Uso                                             |
| ----------------------------- | ----------------------------------------------- |
| Identificador da conta Google | Reconhecer o usuário nos acessos seguintes      |
| Treinador escolhido           | Pular a etapa de escolha após o primeiro acesso |

## Pontos em aberto

- **Onde guardar o treinador:** banco de dados (vale entre aparelhos) ou `localStorage` (mais simples, mas se perde ao trocar de aparelho).
- **Fonte dos sprites de treinador 2D:** ainda não definida. O Pokémon Showdown publica PNGs de avatares; o ideal é copiar alguns para `public/trainers/` no projeto.
- **Trocar de treinador depois:** não definido se o usuário poderá fazer isso.
- **Nome do projeto:** a definir.
  ''
