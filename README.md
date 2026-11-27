# 💰 Finanças API

API REST para controle financeiro pessoal: cadastro e autenticação de usuários, CRUD de transações (receitas e despesas), categorização e resumos mensal e anual.

![CI](https://github.com/V1tinhoo/financas-api/actions/workflows/ci.yml/badge.svg)

**Deploy:** https://financas-api-jemi.onrender.com ([`/health`](https://financas-api-jemi.onrender.com/health)) — plano gratuito do Render; a primeira requisição após inatividade pode levar ~50s.

## Stack

- **Node.js** + **TypeScript**
- **Express 5** (tratamento nativo de erros assíncronos)
- **PostgreSQL** + **Prisma ORM**
- **Zod** para validação de entrada
- **JWT** (jsonwebtoken) + **bcrypt** para autenticação
- **Vitest** + **Supertest** para testes
- Docker, GitHub Actions e Render (blueprint)

## Funcionalidades

- Cadastro e login com JWT; senhas com hash bcrypt
- Categorias padrão criadas automaticamente no cadastro (Salário, Alimentação, Moradia...)
- CRUD de categorias e transações, sempre isoladas por usuário
- Validação de que a categoria tem o mesmo tipo da transação (receita/despesa)
- Listagem de transações com filtros (tipo, categoria, período, busca textual) e paginação
- Valores monetários em `DECIMAL(12,2)`, sem erros de ponto flutuante
- Resumo mensal: receitas, despesas, saldo e distribuição percentual por categoria
- Resumo anual: totais mês a mês
- Respostas de erro padronizadas (`401`, `404`, `409`, `422`...)

## Rodando localmente

Pré-requisitos: Node.js 20+ e Docker (ou um PostgreSQL próprio).

```bash
# 1. Instale as dependências
npm install

# 2. Configure o ambiente
cp .env.example .env

# 3. Suba o PostgreSQL
docker compose up -d db

# 4. Rode as migrações e (opcional) popule com dados de exemplo
npx prisma migrate deploy
npm run db:seed        # cria demo@financas.dev / demo12345

# 5. Inicie em modo desenvolvimento
npm run dev            # http://localhost:3333
```

Para subir API + banco juntos via Docker: `docker compose --profile full up --build`.

### Scripts

| Script | Descrição |
| --- | --- |
| `npm run dev` | Servidor com hot reload (tsx) |
| `npm run build` | Gera o Prisma Client e compila para `dist/` |
| `npm start` | Executa a build |
| `npm run start:prod` | Aplica migrações e inicia (usado no deploy) |
| `npm test` | Roda os testes |
| `npm run typecheck` | Checagem de tipos (código + testes) |
| `npm run db:migrate` | Cria/aplica migrações em desenvolvimento |
| `npm run db:seed` | Popula o banco com um usuário demo |
| `npm run db:studio` | Abre o Prisma Studio |

### Variáveis de ambiente

| Variável | Descrição | Padrão |
| --- | --- | --- |
| `DATABASE_URL` | Connection string do PostgreSQL | — |
| `JWT_SECRET` | Segredo para assinar tokens (mín. 16 caracteres) | — |
| `JWT_EXPIRES_IN` | Validade do token | `1d` |
| `PORT` | Porta HTTP | `3333` |
| `CORS_ORIGIN` | Origens permitidas, separadas por vírgula | `*` |

## Endpoints

Rotas marcadas com 🔒 exigem o header `Authorization: Bearer <token>`.

### Autenticação

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/auth/register` | Cria conta → `{ user, token }` |
| `POST` | `/auth/login` | Autentica → `{ user, token }` |
| `GET` | `/auth/me` 🔒 | Dados do usuário logado |

### Categorias 🔒

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/categories?type=EXPENSE` | Lista (filtro opcional por tipo) |
| `GET` | `/categories/:id` | Detalhe |
| `POST` | `/categories` | Cria `{ name, type }` |
| `PATCH` | `/categories/:id` | Atualiza |
| `DELETE` | `/categories/:id` | Remove (transações ficam sem categoria) |

### Transações 🔒

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/transactions` | Lista paginada com filtros |
| `GET` | `/transactions/:id` | Detalhe |
| `POST` | `/transactions` | Cria |
| `PATCH` | `/transactions/:id` | Atualiza parcialmente |
| `DELETE` | `/transactions/:id` | Remove |

Filtros de `GET /transactions`: `type`, `categoryId`, `from` e `to` (`YYYY-MM-DD`), `search`, `page` (padrão 1) e `limit` (padrão 20, máx. 100).

### Resumos 🔒

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/summary/monthly?year=2026&month=11` | Resumo do mês (padrão: mês atual) |
| `GET` | `/summary/yearly?year=2026` | Totais mês a mês do ano |

### Exemplos

```bash
# Cadastro
curl -X POST http://localhost:3333/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Victor","email":"victor@email.com","password":"senha12345"}'

# Nova despesa
curl -X POST http://localhost:3333/transactions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"description":"Mercado","amount":150.75,"type":"EXPENSE","date":"2026-11-10","categoryId":"<uuid>"}'
```

Resposta de `GET /summary/monthly?year=2026&month=11`:

```json
{
  "period": { "year": 2026, "month": 11, "start": "2026-11-01", "end": "2026-11-30" },
  "income": 4000,
  "expense": 249.75,
  "balance": 3750.25,
  "transactionCount": 3,
  "byCategory": [
    { "categoryId": "…", "name": "Salário", "type": "INCOME", "total": 4000, "count": 1, "percentage": 100 },
    { "categoryId": "…", "name": "Alimentação", "type": "EXPENSE", "total": 200.5, "count": 1, "percentage": 80.28 },
    { "categoryId": null, "name": "Sem categoria", "type": "EXPENSE", "total": 49.25, "count": 1, "percentage": 19.72 }
  ]
}
```

Erros seguem o formato `{ "error": "mensagem", "details": { "campo": ["motivo"] } }`.

## Estrutura

```
src/
├── app.ts                 # Montagem do Express (middlewares e rotas)
├── server.ts              # Bootstrap e graceful shutdown
├── config/env.ts          # Variáveis de ambiente validadas com Zod
├── lib/                   # Prisma Client e utilitários JWT
├── middlewares/           # authenticate, validate, errorHandler
├── errors/                # AppError
└── modules/
    ├── auth/              # schemas · service · routes
    ├── categories/
    ├── transactions/
    └── summary/
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
tests/                     # Testes de integração HTTP (Supertest) com Prisma mockado
```

## Testes

```bash
npm test
```

Os testes exercitam as rotas HTTP de ponta a ponta (validação, autenticação, regras de negócio, serialização) com o Prisma Client mockado via `vitest-mock-extended`, então rodam sem banco de dados — inclusive no CI.

## Deploy (Render)

O repositório inclui um [`render.yaml`](render.yaml) que provisiona a API e um PostgreSQL gratuitos:

1. No Render, **New → Blueprint** e selecione este repositório.
2. O `JWT_SECRET` é gerado automaticamente e o `DATABASE_URL` vem do banco criado.
3. A cada deploy, `npm run start:prod` aplica as migrações pendentes e inicia a API.

Em outras plataformas (Railway, Fly.io), use o `Dockerfile` ou configure build `npm ci --include=dev && npm run build` e start `npm run start:prod`.
