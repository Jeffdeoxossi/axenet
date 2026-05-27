## PATACO DA CASA — Módulo Financeiro

### Banco de dados (migration)

Novas tabelas (todas com `tenant_id`, RLS por terreiro):

- **finance_categories** — categorias de entrada/saída (`name`, `kind` enum `income|expense`, `color`).
- **finance_transactions** — lançamentos (`kind`, `amount numeric(12,2)`, `description`, `category_id`, `occurred_on date`, `member_id?`, `created_by`).
- **member_fees** — mensalidades (`member_id`, `reference_month date`, `amount`, `due_date`, `status` enum `pending|paid|overdue`, `paid_on`, `paid_amount`).

Funções SQL:
- `finance_month_summary(tenant, month)` → entradas, saídas, lucro, previsto, recebido.
- `finance_forecast(tenant, months)` → previsão próximos meses (média móvel + mensalidades pendentes).

RLS:
- SELECT resumido: `is_tenant_member` (qualquer usuário do terreiro vê totais).
- INSERT/UPDATE/DELETE: `is_tenant_admin`.
- `member_fees` SELECT detalhado (inadimplência por médium): apenas admin/super_admin via policy.
- View `finance_public_summary` (security_invoker) só com agregados → consumida por usuários comuns.

### Server functions (`src/lib/finance.functions.ts`)

- `getFinanceSummary({ tenantId, month })` — público no terreiro; retorna saldo, entradas, saídas, lucro, previsto, recebido, séries para gráficos.
- `getFinanceForecast({ tenantId })` — próximos 6 meses.
- `getExpenseBreakdown({ tenantId, month })` — pizza de despesas por categoria.
- `getDelinquency({ tenantId })` — **admin only** (middleware checa role); lista médiuns inadimplentes.
- `listTransactions / createTransaction / updateTransaction / deleteTransaction` — admin.
- `listFees / generateMonthlyFees / markFeePaid` — admin.
- `listCategories / upsertCategory` — admin.

### Rotas (frontend, TanStack)

- `src/routes/_authenticated/index.tsx` — substituir conteúdo da home pelo **Dashboard PATACO DA CASA** (cards + gráficos, visível a todos). Bloco "Inadimplência" só renderiza se `isAdmin`.
- `src/routes/_authenticated/financeiro.index.tsx` — admin: listagem de lançamentos, filtros, botões novo/editar/excluir.
- `src/routes/_authenticated/financeiro.mensalidades.tsx` — admin: geração e baixa de mensalidades, inadimplência.
- `src/routes/_authenticated/financeiro.categorias.tsx` — admin: categorias.
- Adicionar item "PATACO DA CASA" no `AppLayout` (sidebar) com submenu, apenas para admin nas sub-rotas.

### Gráficos

Usar `recharts` (já presente via `chart.tsx`):
- Barras Entradas × Saídas (últimos 6 meses).
- Pizza despesas por categoria.
- Barras positivas/negativas (lucro mensal).
- Linha previsão de caixa (próximos 6 meses).

### Design

- Paleta atual do terreiro (`color_primary`, dourado `#C9A24C`).
- Cards com gradiente sutil, ícones Lucide (`Wallet`, `TrendingUp`, `TrendingDown`, `PiggyBank`, `AlertTriangle`).
- Layout responsivo mobile-first (grid 1 col → 2 → 4).
- Tipografia display já configurada.

### Segurança

- Todas as server fns com `requireSupabaseAuth`.
- `getDelinquency` valida `is_tenant_admin` no handler antes de retornar.
- RLS impede que usuário comum leia `member_fees` diretamente.
