import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { listCategories, upsertCategory, deleteCategory } from "@/lib/finance.functions";

export const Route = createFileRoute("/_authenticated/financeiro/categorias")({
  component: CategoriasPage,
});

function CategoriasPage() {
  const { tenant, isAdmin } = useAuth();
  const list = useServerFn(listCategories);
  const save = useServerFn(upsertCategory);
  const del = useServerFn(deleteCategory);
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  const load = async () => {
    if (!tenant) return;
    const r = await list({ data: { tenantId: tenant.id } });
    setRows(r.rows);
  };
  useEffect(() => { load(); }, [tenant]);

  if (!isAdmin) return <div className="text-sm text-muted-foreground">Acesso restrito.</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-primary">Categorias</h1>
          <p className="text-sm text-muted-foreground">Organize entradas e saídas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />Nova</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nova categoria</DialogTitle></DialogHeader>
            <CatForm
              onSubmit={async (f) => {
                if (!tenant) return;
                await save({ data: { ...f, tenantId: tenant.id } });
                toast.success("Salvo");
                setOpen(false);
                load();
              }}
            />
          </DialogContent>
        </Dialog>
      </header>

      <Card>
        <CardHeader><CardTitle className="font-display text-lg">Lista</CardTitle></CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma categoria.</p>
          ) : (
            <ul className="divide-y">
              {rows.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: c.color }} />
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.kind === "income" ? "Entrada" : "Saída"}
                      </div>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={async () => {
                    if (!confirm("Excluir categoria?")) return;
                    await del({ data: { id: c.id } });
                    load();
                  }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CatForm({ onSubmit }: { onSubmit: (f: any) => Promise<void> }) {
  const [form, setForm] = useState({ name: "", kind: "expense" as "income" | "expense", color: "#6B1320" });
  return (
    <form onSubmit={async (e) => { e.preventDefault(); await onSubmit(form); }} className="space-y-3">
      <div>
        <Label>Nome</Label>
        <Input required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Tipo</Label>
          <Select value={form.kind} onValueChange={(v: any) => setForm({ ...form, kind: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="income">Entrada</SelectItem>
              <SelectItem value="expense">Saída</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Cor</Label>
          <Input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
        </div>
      </div>
      <Button type="submit" className="w-full">Salvar</Button>
    </form>
  );
}
