# PokeSAD  

Sistema de apoio à decisão para montar times de Pokémon.

## Integração Contínua (CI)

O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) é executado em todo `pull_request` e `push` direcionados à branch `main`, validando:

1. **Lint**: `npm run lint` (regras do ESLint)
2. **Typecheck**: `npm run typecheck` (verificação estrita do TypeScript)
3. **Testes do Motor**: `npm test` (testes unitários com `node --test`)
4. **Build da Aplicação**: `npm run build:ci` (`next build` sem exigir banco de dados em runtime)

## Deploy na Vercel

O plano Hobby só publica commits do dono da conta (`CarlosAlexandredevv`). Quando outra pessoa envia ou faz merge em `main`, o workflow [`.github/workflows/vercel-deploy-hook.yml`](.github/workflows/vercel-deploy-hook.yml) faz um POST no Deploy Hook e a Vercel constrói a ponta dessa branch. Push do próprio dono não chama o hook, porque a integração Git já faz esse deploy. O hook não cria commit, então o workflow não dispara de novo.

### Configuração (uma vez)

1. Na Vercel, abra o projeto e vá em **Settings → Git → Deploy Hooks**.
2. Crie um hook para a branch `main` e copie a URL.
3. No GitHub, em **Settings → Secrets and variables → Actions**, crie o secret `VERCEL_DEPLOY_HOOK` com essa URL.

O GitHub Actions precisa estar habilitado no repositório. Sem o secret, um push de quem não é o dono falha com erro explícito e nada é publicado. A URL é uma credencial: não a coloque no repositório.
