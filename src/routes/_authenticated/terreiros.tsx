import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/terreiros")({
  component: TerreirosPage,
});

function TerreirosPage() {
  const { isSuperAdmin, refresh } = useAuth();
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState({ name: "", slug: "", owner_name: "", phone: "", address: "" });

  const load = () => {
    supabase.from("tenants").select("*").order("name").then(({ data }) => setList(data ?? []));
  };
  useEffect(load, []);

  if (!isSuperAdmin) {
    return (
      <Card className="mx-auto max-w-md p-8 text-center">
        <p>Apenas super-administradores podem gerenciar terreiros.</p>
      </Card>
    );
  }

  const create = async (e: FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("tenants").insert(form);
    if (error) toast.error(error.message);
    else { toast.success("Terreiro criado"); setForm({ name: "", slug: "", owner_name: "", phone: "", address: "" }); load(); await refresh(); }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-4xl text-primary">Terreiros</h1>
        <p className="text-muted-foreground">Gerenciar terreiros cadastrados na plataforma</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Novo terreiro</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Nome *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <Label className="mb-1.5 block">Slug (subdomínio) *</Label>
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} required placeholder="tupja" />
            </div>
            <div>
              <Label className="mb-1.5 block">Responsável</Label>
              <Input value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} />
            </div>
            <div>
              <Label className="mb-1.5 block">Telefone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Endereço</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit">Cadastrar terreiro</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {list.map((t) => (
          <Card key={t.id}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg gradient-wine-gold">
                {t.logo_url ? <img src={t.logo_url} className="h-full w-full rounded-lg object-cover" /> : <Building2 className="h-6 w-6 text-white" />}
              </div>
              <div className="flex-1">
                <div className="font-display text-xl">{t.name}</div>
                <div className="text-sm text-muted-foreground">/{t.slug} · {t.owner_name ?? "—"}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
