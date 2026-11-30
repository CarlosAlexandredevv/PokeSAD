# Design Spec — Entrar como convidado

**Data:** 2026-11-30
**Projeto:** PokeSAD
**Escopo:** Liberar o app sem conta Google. Treinador, box e times salvos ficam neste navegador. Ao entrar com Google, esses dados sobem para a conta e o modo convidado acaba.

---

## 1. Problema e objetivo

A tela inicial só abre o app depois do Google. Sem sessão, a pessoa nem escolhe treinador. Box e times salvos estão no banco, presos a essa conta. O ranking não depende de login: o motor roda no navegador.

O login com Google trava a entrada inteira. Quem só quer montar time e ver o ranking precisa de uma conta.

**Objetivo:** um convidado usa treinador, arena, ranking, box e times salvos neste navegador. O Google fica disponível para guardar isso na conta. A batalha online continua pedindo Google, porque o lobby é um usuário no banco.

---

## 2. Decisões

- O convidado é um estado deste navegador, na chave `localStorage` `pokesad-guest`. Não cria `User`, sessão nem linha no banco.
- Ao entrar com Google, treinador, box e times locais sobem para a conta e a chave é apagada.
- Se a conta já tem dados, a junção soma. A box é a união. Os times locais entram ao lado dos da conta. O treinador da conta permanece quando já existe.
- Tema, jornada, filtros locais e o time solto na arena ficam como estão hoje. Não entram na junção.
- Conta anônima do Better Auth e convidado gravado no servidor ficam de fora.

---

## 3. Regra de negócio

Documentar em `AGENTS.md` como **RN18**:

- Sem sessão Google, **Entrar como convidado** grava `pokesad-guest` e libera a mesma sequência de quem tem conta: treinador, arena, ranking, box e times salvos.
- O objeto local guarda `trainer` (`string | null`), `boxIds` (`number[]`) e `teams`. Cada time tem `id` gerado no navegador, `name` e `pokemonIds`. Esse `id` só organiza criar, abrir, renomear e excluir neste aparelho. A junção não o grava no banco.
- Criar, renomear, editar e excluir time, e ligar ou desligar Pokémon na box, alteram só esse objeto. Valem as regras já existentes: no máximo 300 Pokémon na box, no máximo 12 times, nome único de 1 a 24 caracteres, 1 a 6 Pokémon sem repetir e só espécies do pool.
- O time montado na arena continua em memória. Recarregar a página preserva treinador, box e times salvos.
- **Sair** apaga `pokesad-guest` e volta à tela de login.
- A batalha online exige sessão Google. No modo convidado, a entrada da batalha não abre o lobby.
- Com sessão Google e `pokesad-guest` ainda presente, o cliente envia o objeto uma vez. O servidor valida de novo. A chave local só some depois da resposta ok.
- Junção da box: os ids da conta ficam, na ordem atual. Entram depois os ids do convidado que ainda não estão na conta e que existem no pool, até 300. A junção não remove id da conta. Se a conta já tem 300 ou mais, nenhum id local entra.
- Junção dos times: os times da conta permanecem. Cada time local válido é criado na ordem salva. Um time local não é criado de novo quando a conta já tem um time com os mesmos Pokémon, na mesma ordem, e o nome é o nome local ou esse nome seguido de ` (n)`. Nome já usado por outro elenco vira `Nome (2)`, `Nome (3)`, e assim por diante, se o resultado couber em 24 caracteres. Entram na conta de nomes usados os times da conta e os times já aceitos nesta mesma junção. Sem sufixo livre, ou com a conta já em 12 times, o time fica de fora.
- Treinador: o da conta permanece se já existir. Se a conta não tem treinador e o id local é um treinador válido, ele passa a ser o da conta. Se continuar sem treinador, a tela de escolha de treinador abre.
- O resultado é determinístico para a mesma conta e o mesmo objeto local.

---

## 4. Arquitetura

Três unidades. As actions de conta continuam exigindo sessão.

### 4.1 Estado local

Módulo de cliente que lê e grava `pokesad-guest`.

- A chave ausente significa visitante na tela de login.
- A chave presente significa modo convidado, mesmo com treinador ainda vazio.
- JSON ilegível é apagado e tratado como chave ausente.
- Falha ao gravar não altera o estado que a tela já mostra.

### 4.2 Junção pura

Função pura, sem banco e sem `fetch`, em TypeScript estrito. Recebe a conta (`trainer`, `boxIds`, times com `name` e `pokemonIds`) e o objeto do convidado. Devolve:

- `trainer` final
- `boxIds` finais
- times a criar, já com o nome resolvido
- o que ficou de fora: ids de box ignorados, ids de box além de 300, times inválidos, times sem sufixo possível, times além de 12

A action de importação só aplica esse resultado na conta autenticada. Dois envios do mesmo objeto não criam o mesmo time duas vezes, pela regra de nome e elenco da seção 3.

### 4.3 Interface

`PokeSadApp` trata `pokesad-guest` como passagem da tela de login. Treinador, box e times saem do objeto local. Com sessão Google, saem do servidor, como hoje. Se a sessão aparece e a chave ainda existe, a junção roda antes do app usar a conta.

No modo convidado a interface não chama as actions de conta. Essas actions continuam respondendo "Não autenticado." se forem chamadas direto.

---

## 5. Tela

Textos em português. Botões com altura de toque adequada, no tema claro e no escuro, no desktop e no celular.

**Login.** `ENTRAR COM GOOGLE` continua o botão dourado. Abaixo, `ENTRAR COMO CONVIDADO`. O texto do cartão diz que o Google guarda times e box na conta, e que o convidado guarda isso só neste navegador. O convidado segue para a escolha de treinador.

**App.** A barra mostra o nome **Convidado**. No menu START, acima de `ENCERRAR SESSÃO`, fica `ENTRAR COM GOOGLE`, no mesmo fluxo de hoje, conservando o endereço da página. `ENCERRAR SESSÃO` apaga `pokesad-guest`.

**Batalha.** Arena e ranking seguem liberados. A batalha mostra um painel: a batalha online pede uma conta Google, com o botão de entrar. O lobby não abre.

---

## 6. Falhas

- `pokesad-guest` ilegível abre a tela de login e a chave é apagada.
- Gravação recusada pelo navegador mantém a tela como estava e avisa que não foi possível guardar neste aparelho.
- Junção que falha no servidor mantém a chave. O aviso diz que os dados continuam neste navegador. A próxima abertura tenta de novo.
- O aviso do que ficou de fora só aparece quando o servidor conclui. Com algo importado, o texto diz quantos Pokémon entraram na box e quantos times foram criados. Em seguida, só se houver sobra, diz o que ficou de fora: Pokémon inválido, box cheia, time inválido, nome sem sufixo ou limite de 12 times. Objeto local vazio não gera aviso.
- O redirect do Google não apaga `localStorage`. A junção usa a chave que sobreviveu à volta.

---

## 7. Testes

Um teste da função pura cobre:

- união da box até 300, sem remover id da conta e sem acrescentar quando a conta já está em 300
- id local desconhecido ignorado
- treinador da conta preservado
- treinador local aplicado só quando a conta não tem treinador
- time com o mesmo nome e o mesmo elenco ignorado
- time de mesmo elenco já salvo como `Nome (2)` ignorado no segundo envio
- nome repetido com outro elenco virando `Nome (2)`
- nome sem espaço para sufixo ficando de fora
- o time que passaria de 12 ficando de fora

No navegador: entrar como convidado, escolher treinador, guardar um Pokémon na box, recarregar e ver o mesmo treinador e a mesma box, sair e ver a tela de login.

---

## 8. Fora de escopo

- Plugin anônimo do Better Auth e usuário convidado no banco
- Batalha online sem conta Google
- Subir tema, jornada, filtros ou o time solto na arena
- Substituir box, times ou treinador da conta pelos dados locais
- Sincronizar o convidado entre aparelhos sem Google
