# CI e Deploy

> Status: **proposta**. Nenhum workflow foi criado ainda; a implementação está prevista para a Sprint 9 (ou antes, se você decidir antecipar).

## GitHub Actions — o que faz sentido neste projeto

| # | Workflow | Quando roda | O que faz | Prioridade |
|---|---|---|---|---|
| 1 | **CI** | push e pull request | Frontend: `npm ci` → lint → `npm test` → build. Backend: JDK 21 + **PostgreSQL como service container** → `mvn verify` | **Alta** |
| 2 | **Proteção da branch `master`** | — (configuração do repositório) | Merge só com o CI verde | **Alta** |
| 3 | **Dependabot** | semanal | PRs automáticos de atualização para npm, Maven e as próprias Actions | Alta |
| 4 | **Cobertura** | junto com o CI | `vitest --coverage` + JaCoCo; publica o relatório como artifact | Média |
| 5 | **E2E com Playwright** | PR para `master` | Sobe PostgreSQL + backend + frontend e joga uma partida de verdade no navegador | Média |
| 6 | **CodeQL** | push, PR e semanal | Análise de segurança do código JavaScript e Java | Média |
| 7 | **Deploy** | depois do CI verde na `master` | Vercel pela integração Git; backend no Render via *deploy hook* | Sprint 9 |
| 8 | **Release** | tag `v*` | Cria a GitHub Release com o changelog | Baixa |

## Exemplo do workflow de CI (proposta)

`.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [master]
  pull_request:

jobs:
  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build

  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:17-alpine
        env:
          POSTGRES_USER: towtrix
          POSTGRES_PASSWORD: towtrix
          POSTGRES_DB: towtrix_test
        ports: ['5432:5432']
        options: >-
          --health-cmd "pg_isready -U towtrix"
          --health-interval 5s --health-timeout 3s --health-retries 10
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-java@v5
        with:
          distribution: temurin
          java-version: '21'
          cache: maven
      - run: mvn -B verify
        env:
          DB_PASSWORD: towtrix   # senha só do container descartável do CI
```

**Por que vale a pena:** o backend passa a ser compilado e testado contra um PostgreSQL real a cada push, sem depender da sua máquina. A senha no YAML é só a do container descartável do CI, não um segredo; segredos de produção vão em **Settings → Secrets and variables → Actions**.

## Plano de deploy (Sprint 9)

| Parte | Onde | Observações |
|---|---|---|
| Frontend (SPA estática) | **Vercel** | `VITE_API_URL` apontando para o backend; sem SSR (RNF04) |
| Backend | **Render** (Web Service com Docker) | O Render injeta `PORT`; variáveis `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGINS` |
| Banco | **Render PostgreSQL** | Converter a URL do Render (`postgres://…`) para o formato JDBC (`jdbc:postgresql://…`) |

Checklist de produção:
- `CORS_ALLOWED_ORIGINS` = domínio da Vercel, sem `*`.
- Healthcheck (Spring Boot Actuator `/actuator/health`).
- Dockerfile multi-stage (build Maven → imagem só com o JRE).
- Rate limit no `POST /api/scores`.
