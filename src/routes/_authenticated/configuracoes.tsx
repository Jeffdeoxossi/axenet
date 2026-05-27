import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  component: ConfigPage,
});

function ConfigPage() {
  const { tenant, refresh } = useAuth();
  const [form, setForm] = useState<any>({});
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (tenant) setForm({ ...tenant });
  }, [tenant?.id]);

  if (!tenant) return null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let logo_url = form.logo_url;
      if (logoFile) {
        const ext = logoFile.name.split(".").pop();
        const path = `${tenant.id}/logo-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("tenant-logos").upload(path, logoFile, { upsert: true });
        if (upErr) throw upErr;
        logo_url = supabase.storage.from("tenant-logos").getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from("tenants").update({
        name: form.name, address: form.address, phone: form.phone,
        owner_name: form.owner_name, color_primary: form.color_primary,
        color_accent: form.color_accent, logo_url,
      }).eq("id", tenant.id);
      if (error) throw error;
      toast.success("Configurações salvas");
      await refresh();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-4xl text-primary">Configurações do terreiro</h1>
        <p className="text-muted-foreground">Identidade visual e dados do terreiro</p>
      </div>

      <form onSubmit={save} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Dados</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Nome do terreiro</Label>
              <Input value={form.name ?? ""} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <Label className="mb-1.5 block">Responsável</Label>
              <Input value={form.owner_name ?? ""} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} />
            </div>
            <div>
              <Label className="mb-1.5 block">Telefone</Label>
              <Input value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Endereço</Label>
              <Input value={form.address ?? ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Identidade visual</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Logo</Label>
              <div className="flex items-center gap-4">
                {form.logo_url && <img src={form.logo_url} alt="" className="h-16 w-16 rounded-lg object-cover" />}
                <Input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">Cor primária</Label>
              <Input type="color" value={form.color_primary ?? "#6B1320"} onChange={(e) => setForm({ ...form, color_primary: e.target.value })} />
            </div>
            <div>
              <Label className="mb-1.5 block">Cor de destaque</Label>
              <Input type="color" value={form.color_accent ?? "#C9A24C"} onChange={(e) => setForm({ ...form, color_accent: e.target.value })} />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar alterações"}</Button>
        </div>
      </form>
    </div>
  );
}
