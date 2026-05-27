import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Plus } from "lucide-react";
import { listFees, generateMonthlyFees, markFeePaid, getDelinquency } from "@/lib/finance.functions";

export const Route = createFileRoute("/_authenticated/financeiro/mensalidades")({
  component: MensalidadesPage,
});

const fmt = (n: any) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(n ?? 0));

function MensalidadesPage() {
  const { tenant, isAdmin } = useAuth();
  const list = useServerFn(listFees);
  const gen = useServerFn(generateMonthlyFees);
  const pay = useServerFn(markFeePaid);
  const delq = useServerFn(getDelinquency);
  const [rows, setRows] = useState<any[]>([]);
  const [delinq, setDelinq] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  const load = async () => {
    if (!tenant) return;
    const [r, d] = await Promise.all([
      list({ data: { tenantId: tenant.id } }),
      delq({ data: { tenantId: tenant.id } }),
    ]);
    setRows(r.rows);
    setDelinq(d.rows);
  };
  useEffect(() => { load(); }, [tenant]);

  if (!isAdmin) return <div className="text-sm text-muted-foreground">Acesso restrito.</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-primary">Mensalidades</h1>
          <p className="text-sm text-muted-foreground">Pataco da Casa · contribuições dos médiuns</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />Gerar mês</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Gerar mensalidades</DialogTitle></DialogHeader>
            <GenForm onSubmit={async (f) => {
              if (!tenant) return;
              try {
                const r = await gen({ data: { tenantId: tenant.id, ...f } });
                toast.success(`${r.created} mensalidades geradas`);
                setOpen(false);
                load();
              } catch (e: any) { toast.error(e.message); }
            }} />
          </DialogContent>
        </Dialog>
      </header>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Inadimplentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {delinq.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ninguém em atraso.</p>
          ) : (
            <ul className="divide-y">
              {delinq.map((d) => (
                <li key={d.member_id} className="flex items-center justify-between py-2">
                  <Link to="/membros/$id" params={{ id: d.member_id }} className="font-medium hover:underline">
                    {d.member_name}
                  </Link>
                  <div className="text-right text-sm">
                    <div className="text-destructive">{fmt(d.total_due)}</div>
                    <div className="text-xs text-muted-foreground">{d.months_overdue} mês(es)</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="font-display text-lg">Histórico</CardTitle></CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma mensalidade.</p>
          ) : (
            <ul className="divide-y">
              {rows.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <div className="font-medium">{f.members?.full_name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">
                      Ref. {new Date(f.reference_month).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                      {" · Venc. "}
                      {new Date(f.due_date).toLocaleDateString("pt-BR")}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span>{fmt(f.amount)}</span>
                    {f.status === "paid" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Paga
                      </span>
                    ) : (
                      <Button size="sm" variant="outline" onClick={async () => {
                        await pay({ data: { id: f.id, paidAmount: Number(f.amount), paidOn: new Date().toISOString().slice(0, 10) } });
                        toast.success("Baixa registrada");
                        load();
                      }}>
                        Marcar paga
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function GenForm({ onSubmit }: { onSubmit: (f: any) => Promise<void> }) {
  const today = new Date();
  const [form, setForm] = useState({
    month: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`,
    amount: "50",
    dueDate: new Date(today.getFullYear(), today.getMonth(), 10).toISOString().slice(0, 10),
  });
  return (
    <form onSubmit={async (e) => { e.preventDefault(); await onSubmit({ ...form, amount: Number(form.amount) }); }} className="space-y-3">
      <div>
        <Label>Mês de referência</Label>
        <Input type="date" required value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Valor (R$)</Label>
          <Input type="number" step="0.01" min="0" required value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </div>
        <div>
          <Label>Vencimento</Label>
          <Input type="date" required value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Gera uma mensalidade pendente para cada médium do terreiro (ignora se já existir).
      </p>
      <Button type="submit" className="w-full">Gerar</Button>
    </form>
  );
}
