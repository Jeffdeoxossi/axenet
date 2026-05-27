import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/giras/nova")({
  component: NovaGiraPage,
});

const ROLES = [
  { key: "cambone_id", label: "Cambone responsável" },
  { key: "porteira1_id", label: "Médium porteira 1" },
  { key: "porteira2_id", label: "Médium porteira 2" },
  { key: "defumacao_id", label: "Médium responsável pela defumação" },
  { key: "fichas_id", label: "Médium responsável pelas fichas" },
  { key: "altar_id", label: "Médium responsável pelo altar" },
  { key: "dirigente_id", label: "Médium responsável pela gira do dia" },
];

function NovaGiraPage() {
  const { tenant } = useAuth();
  const nav = useNavigate();
  const [members, setMembers] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ name: "", date: "", time: "", description: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!tenant) return;
    supabase.from("members").select("id, full_name").eq("tenant_id", tenant.id).order("full_name")
      .then(({ data }) => setMembers(data ?? []));
  }, [tenant]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setLoading(true);
    try {
      const payload: any = {
        tenant_id: tenant.id, name: form.name, date: form.date,
        time: form.time || null, description: form.description || null,
      };
      ROLES.forEach((r) => { payload[r.key] = form[r.key] || null; });
      const { data, error } = await supabase.from("giras").insert(payload).select().single();
      if (error) throw error;
      toast.success("Gira criada!");
      nav({ to: "/giras/$id", params: { id: data.id } });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/giras" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
      </Link>
      <h1 className="font-display text-4xl text-primary">Nova gira</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Informações</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Nome da gira *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <Label className="mb-1.5 block">Data *</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div>
              <Label className="mb-1.5 block">Horário</Label>
              <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Descrição</Label>
              <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Responsáveis</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {ROLES.map((r) => (
              <div key={r.key}>
                <Label className="mb-1.5 block">{r.label}</Label>
                <Select value={form[r.key] ?? ""} onValueChange={(v) => setForm({ ...form, [r.key]: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione um membro" /></SelectTrigger>
                  <SelectContent>
                    {members.map((m) => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => nav({ to: "/giras" })}>Cancelar</Button>
          <Button type="submit" disabled={loading}>{loading ? "Salvando..." : "Criar gira"}</Button>
        </div>
      </form>
    </div>
  );
}
