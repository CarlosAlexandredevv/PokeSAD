---
name: github-issue-pr
description: Cria issues no GitHub, implementa o escopo de uma issue e conduz branch, commit, push e pull request neste repositório. Use quando o usuário pedir para criar issue, abrir task, implementar issue, criar branch, commitar, dar push ou abrir PR.
---

# Issue, implementação e pull request

Repositório: `CarlosAlexandredevv/PokeSAD`. Base: `main`. Textos de issue, commit e PR em português, com prefixo convencional.

## Conta do GitHub

O `gh` ativo pode ser `carlos-pagou`, que não enxerga este repositório. Antes de qualquer comando `gh`:

```bash
gh api user --jq .login
```

Se não for `CarlosAlexandredevv`:

```bash
gh auth switch --user CarlosAlexandredevv
```

Confirme com `gh repo view --json nameWithOwner`.

## Criar issue

Pare depois de criar. Não crie branch, não altere código e não abra PR, a menos que a mesma mensagem peça para implementar.

1. Título curto, no infinitivo, sem prefixo `feat:`.
2. Corpo:

```markdown
## Contexto
[Por que isso existe]

## O que fazer
- [Passo verificável]

## Critérios de aceite
- [ ] [Condição observável]

## Fora de escopo
- [O que não entra]
```

3. Crie e devolva o número e a URL:

```bash
gh issue create --title "Título" --body "$(cat <<'EOF'
## Contexto

## O que fazer

## Critérios de aceite

## Fora de escopo
EOF
)"
```

Não invente labels.

## Implementar uma issue

Só quando o usuário pedir para implementar. Leia a issue inteira (`gh issue view N`) e limite o diff ao que ela pede. Regras de produto estão em `AGENTS.md`.

1. Atualize `main` e crie a branch a partir dela.
2. Implemente. UI: confira o fluxo no browser. Motor de decisão: `npm test`.
3. Um commit, push e PR que fecha a issue.
4. Responda com a URL do PR. Não faça merge.

## Branch

```bash
git fetch origin main
git checkout main
git pull origin main
git checkout -b tipo/slug-curto
```

`tipo` é `feat`, `fix`, `refactor`, `chore`, `ci` ou `docs`. Slug em kebab-case, sem acento, sem o número da issue.

## Commit

Um commit por issue. Mensagem: `tipo: descrição no infinitivo`, sem ponto final.

```bash
git add <arquivos>
git commit -m "$(cat <<'EOF'
tipo: descrição no infinitivo

EOF
)"
```

Não altere `git config`, não use `--no-verify`, não coloque `Co-authored-by` e não faça amend.

## Push e pull request

```bash
git push -u origin HEAD
gh pr create --base main --title "tipo: descrição no infinitivo" --body "$(cat <<'EOF'
## Resumo
- 

## Plano de teste
- [ ] 

Closes #N
EOF
)"
```

`Closes #N` fica em inglês para o GitHub fechar a issue no merge. Título do PR igual ao do commit.

Se o pedido for só commit, ou só push, ou só PR, execute só essa parte.
