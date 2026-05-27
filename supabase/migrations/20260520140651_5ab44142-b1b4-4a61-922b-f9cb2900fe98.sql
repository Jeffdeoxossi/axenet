
-- Enums
DO $$ BEGIN
  CREATE TYPE public.finance_kind AS ENUM ('income', 'expense');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.fee_status AS ENUM ('pending', 'paid', 'overdue');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Categories
CREATE TABLE IF NOT EXISTS public.finance_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  kind public.finance_kind NOT NULL,
  color text NOT NULL DEFAULT '#6B1320',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.finance_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY finance_categories_select ON public.finance_categories
  FOR SELECT TO authenticated USING (public.is_tenant_member(auth.uid(), tenant_id));
CREATE POLICY finance_categories_admin ON public.finance_categories
  FOR ALL TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id))
  WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id));

-- Transactions
CREATE TABLE IF NOT EXISTS public.finance_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  kind public.finance_kind NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  description text NOT NULL,
  category_id uuid REFERENCES public.finance_categories(id) ON DELETE SET NULL,
  occurred_on date NOT NULL DEFAULT CURRENT_DATE,
  member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_finance_tx_tenant_date ON public.finance_transactions(tenant_id, occurred_on);
ALTER TABLE public.finance_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY finance_tx_select ON public.finance_transactions
  FOR SELECT TO authenticated USING (public.is_tenant_member(auth.uid(), tenant_id));
CREATE POLICY finance_tx_admin ON public.finance_transactions
  FOR ALL TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id))
  WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id));

CREATE TRIGGER finance_tx_touch BEFORE UPDATE ON public.finance_transactions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Member fees (mensalidades) — DETAILS restricted to admins
CREATE TABLE IF NOT EXISTS public.member_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  reference_month date NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  due_date date NOT NULL,
  status public.fee_status NOT NULL DEFAULT 'pending',
  paid_on date,
  paid_amount numeric(12,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, reference_month)
);
CREATE INDEX IF NOT EXISTS idx_member_fees_tenant_month ON public.member_fees(tenant_id, reference_month);
ALTER TABLE public.member_fees ENABLE ROW LEVEL SECURITY;

-- Admins manage everything; members can see only their own fees
CREATE POLICY member_fees_admin_all ON public.member_fees
  FOR ALL TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id))
  WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id));

CREATE POLICY member_fees_self_select ON public.member_fees
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.members m WHERE m.id = member_fees.member_id AND m.user_id = auth.uid())
  );

CREATE TRIGGER member_fees_touch BEFORE UPDATE ON public.member_fees
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Aggregated summary function (safe for any tenant member)
CREATE OR REPLACE FUNCTION public.finance_month_summary(_tenant_id uuid, _month date)
RETURNS TABLE(
  month date,
  income numeric,
  expense numeric,
  profit numeric,
  expected numeric,
  received numeric,
  balance numeric
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _start date := date_trunc('month', _month)::date;
  _end date := (_start + interval '1 month')::date;
BEGIN
  IF NOT public.is_tenant_member(auth.uid(), _tenant_id) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT
    _start,
    COALESCE((SELECT SUM(amount) FROM finance_transactions WHERE tenant_id = _tenant_id AND kind='income' AND occurred_on >= _start AND occurred_on < _end), 0),
    COALESCE((SELECT SUM(amount) FROM finance_transactions WHERE tenant_id = _tenant_id AND kind='expense' AND occurred_on >= _start AND occurred_on < _end), 0),
    COALESCE((SELECT SUM(CASE WHEN kind='income' THEN amount ELSE -amount END) FROM finance_transactions WHERE tenant_id = _tenant_id AND occurred_on >= _start AND occurred_on < _end), 0),
    COALESCE((SELECT SUM(amount) FROM member_fees WHERE tenant_id = _tenant_id AND reference_month = _start), 0),
    COALESCE((SELECT SUM(COALESCE(paid_amount, amount)) FROM member_fees WHERE tenant_id = _tenant_id AND reference_month = _start AND status='paid'), 0),
    COALESCE((SELECT SUM(CASE WHEN kind='income' THEN amount ELSE -amount END) FROM finance_transactions WHERE tenant_id = _tenant_id AND occurred_on < _end), 0);
END;
$$;

-- Series for the last N months (aggregated)
CREATE OR REPLACE FUNCTION public.finance_monthly_series(_tenant_id uuid, _months int DEFAULT 6)
RETURNS TABLE(month date, income numeric, expense numeric, profit numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE _start date := (date_trunc('month', CURRENT_DATE) - ((_months - 1) || ' months')::interval)::date;
BEGIN
  IF NOT public.is_tenant_member(auth.uid(), _tenant_id) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  WITH months AS (
    SELECT generate_series(_start, date_trunc('month', CURRENT_DATE)::date, '1 month')::date AS m
  )
  SELECT m.m,
    COALESCE(SUM(CASE WHEN t.kind='income' THEN t.amount END), 0),
    COALESCE(SUM(CASE WHEN t.kind='expense' THEN t.amount END), 0),
    COALESCE(SUM(CASE WHEN t.kind='income' THEN t.amount ELSE -t.amount END), 0)
  FROM months m
  LEFT JOIN finance_transactions t
    ON t.tenant_id = _tenant_id
   AND date_trunc('month', t.occurred_on)::date = m.m
  GROUP BY m.m
  ORDER BY m.m;
END;
$$;

-- Expense breakdown by category
CREATE OR REPLACE FUNCTION public.finance_expense_breakdown(_tenant_id uuid, _month date)
RETURNS TABLE(category text, color text, total numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _start date := date_trunc('month', _month)::date;
  _end date := (_start + interval '1 month')::date;
BEGIN
  IF NOT public.is_tenant_member(auth.uid(), _tenant_id) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT COALESCE(c.name, 'Sem categoria'), COALESCE(c.color, '#888'), SUM(t.amount)
  FROM finance_transactions t
  LEFT JOIN finance_categories c ON c.id = t.category_id
  WHERE t.tenant_id = _tenant_id AND t.kind='expense'
    AND t.occurred_on >= _start AND t.occurred_on < _end
  GROUP BY c.name, c.color
  ORDER BY SUM(t.amount) DESC;
END;
$$;

-- Forecast: next N months — uses pending fees + average monthly expense
CREATE OR REPLACE FUNCTION public.finance_forecast(_tenant_id uuid, _months int DEFAULT 6)
RETURNS TABLE(month date, projected_income numeric, projected_expense numeric, projected_balance numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _avg_expense numeric;
  _current_balance numeric;
BEGIN
  IF NOT public.is_tenant_member(auth.uid(), _tenant_id) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  SELECT COALESCE(AVG(monthly), 0) INTO _avg_expense FROM (
    SELECT date_trunc('month', occurred_on) d, SUM(amount) monthly
    FROM finance_transactions
    WHERE tenant_id = _tenant_id AND kind='expense' AND occurred_on >= (CURRENT_DATE - interval '6 months')
    GROUP BY 1
  ) x;
  SELECT COALESCE(SUM(CASE WHEN kind='income' THEN amount ELSE -amount END), 0)
    INTO _current_balance
  FROM finance_transactions WHERE tenant_id = _tenant_id;

  RETURN QUERY
  WITH months AS (
    SELECT generate_series(date_trunc('month', CURRENT_DATE)::date, (date_trunc('month', CURRENT_DATE) + ((_months - 1) || ' months')::interval)::date, '1 month')::date AS m
  ), proj AS (
    SELECT m.m,
      COALESCE((SELECT SUM(amount) FROM member_fees WHERE tenant_id=_tenant_id AND reference_month = m.m), 0) AS pi,
      _avg_expense AS pe
    FROM months m
  )
  SELECT p.m, p.pi, p.pe,
    _current_balance + SUM(p.pi - p.pe) OVER (ORDER BY p.m)
  FROM proj p
  ORDER BY p.m;
END;
$$;

-- Delinquency view (admin-only via RLS on member_fees)
CREATE OR REPLACE FUNCTION public.finance_delinquency(_tenant_id uuid)
RETURNS TABLE(member_id uuid, member_name text, months_overdue int, total_due numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_tenant_admin(auth.uid(), _tenant_id) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  RETURN QUERY
  SELECT m.id, m.full_name, COUNT(f.*)::int, COALESCE(SUM(f.amount), 0)
  FROM members m
  JOIN member_fees f ON f.member_id = m.id
  WHERE m.tenant_id = _tenant_id
    AND f.status <> 'paid'
    AND f.due_date < CURRENT_DATE
  GROUP BY m.id, m.full_name
  ORDER BY COUNT(f.*) DESC, SUM(f.amount) DESC;
END;
$$;
