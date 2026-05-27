import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const tenantInput = z.object({ tenantId: z.string().uuid() });
const tenantMonthInput = z.object({ tenantId: z.string().uuid(), month: z.string() });

export const getFinanceDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => tenantMonthInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const [summary, series, breakdown, forecast] = await Promise.all([
      supabase.rpc("finance_month_summary", { _tenant_id: data.tenantId, _month: data.month }),
      supabase.rpc("finance_monthly_series", { _tenant_id: data.tenantId, _months: 6 }),
      supabase.rpc("finance_expense_breakdown", { _tenant_id: data.tenantId, _month: data.month }),
      supabase.rpc("finance_forecast", { _tenant_id: data.tenantId, _months: 6 }),
    ]);
    if (summary.error) throw new Error(summary.error.message);
    return {
      summary: summary.data?.[0] ?? null,
      series: series.data ?? [],
      breakdown: breakdown.data ?? [],
      forecast: forecast.data ?? [],
    };
  });

export const getDelinquency = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => tenantInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: rows, error } = await supabase.rpc("finance_delinquency", { _tenant_id: data.tenantId });
    if (error) throw new Error(error.message);
    return { rows: rows ?? [] };
  });

const txInput = z.object({
  tenantId: z.string().uuid(),
  kind: z.enum(["income", "expense"]),
  amount: z.number().nonnegative().max(99999999),
  description: z.string().min(1).max(500),
  categoryId: z.string().uuid().nullable().optional(),
  occurredOn: z.string(),
  memberId: z.string().uuid().nullable().optional(),
});

export const listTransactions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ tenantId: z.string().uuid(), limit: z.number().max(500).default(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("finance_transactions")
      .select("id,kind,amount,description,occurred_on,category_id,member_id,finance_categories(name,color)")
      .eq("tenant_id", data.tenantId)
      .order("occurred_on", { ascending: false })
      .limit(data.limit);
    if (error) throw new Error(error.message);
    return { rows: rows ?? [] };
  });

export const createTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => txInput.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("finance_transactions").insert({
      tenant_id: data.tenantId,
      kind: data.kind,
      amount: data.amount,
      description: data.description,
      category_id: data.categoryId ?? null,
      occurred_on: data.occurredOn,
      member_id: data.memberId ?? null,
      created_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("finance_transactions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listCategories = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => tenantInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("finance_categories")
      .select("*")
      .eq("tenant_id", data.tenantId)
      .order("name");
    if (error) throw new Error(error.message);
    return { rows: rows ?? [] };
  });

export const upsertCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid().optional(),
      tenantId: z.string().uuid(),
      name: z.string().min(1).max(80),
      kind: z.enum(["income", "expense"]),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6B1320"),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const payload = { tenant_id: data.tenantId, name: data.name, kind: data.kind, color: data.color };
    const q = data.id
      ? context.supabase.from("finance_categories").update(payload).eq("id", data.id)
      : context.supabase.from("finance_categories").insert(payload);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("finance_categories").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listFees = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ tenantId: z.string().uuid(), month: z.string().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("member_fees")
      .select("id,reference_month,amount,due_date,status,paid_on,paid_amount,member_id,members(full_name)")
      .eq("tenant_id", data.tenantId)
      .order("due_date", { ascending: false });
    if (data.month) q = q.eq("reference_month", data.month);
    const { data: rows, error } = await q.limit(500);
    if (error) throw new Error(error.message);
    return { rows: rows ?? [] };
  });

export const generateMonthlyFees = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      tenantId: z.string().uuid(),
      month: z.string(),
      amount: z.number().nonnegative().max(99999999),
      dueDate: z.string(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: members, error: e1 } = await context.supabase
      .from("members")
      .select("id")
      .eq("tenant_id", data.tenantId);
    if (e1) throw new Error(e1.message);
    if (!members?.length) return { created: 0 };
    const rows = members.map((m) => ({
      tenant_id: data.tenantId,
      member_id: m.id,
      reference_month: data.month,
      amount: data.amount,
      due_date: data.dueDate,
      status: "pending" as const,
    }));
    const { error } = await context.supabase.from("member_fees").upsert(rows, {
      onConflict: "member_id,reference_month",
      ignoreDuplicates: true,
    });
    if (error) throw new Error(error.message);
    return { created: rows.length };
  });

export const markFeePaid = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid(),
      paidAmount: z.number().nonnegative(),
      paidOn: z.string(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("member_fees")
      .update({ status: "paid", paid_amount: data.paidAmount, paid_on: data.paidOn })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
