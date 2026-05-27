import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useState, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CARGOS, ORIXAS, calcAge } from "@/lib/constants";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/membros/novo")({
  component: NovoMembroPage,
});

function NovoMembroPage() {
  const { tenant } = useAuth();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "", address: "", birth_date: "", rg: "", cpf: "",
    phone: "", email: "", orixa: "", cargo: "",
    guardian_name: "", guardian_phone: "", notes: "",
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [authFile, setAuthFile] = useState<File | null>(null);

  const age = calcAge(form.birth_date);
  const isMinor = age !== null && age < 18;

  const upload = async (file: File, bucket: string) => {
    const ext = file.name.split(".").pop();
    const path = `${tenant!.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file);
    if (error) throw error;
    if (bucket === "authorizations") return path; // private
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    if (isMinor && (!form.guardian_name || !form.guardian_phone || !authFile)) {
      toast.error("Para menor de idade, responsável e autorização são obrigatórios.");
      return;
    }
    setLoading(true);
    try {
      const photo_url = photo ? await upload(photo, "member-photos") : null;
      const authorization_file_url = authFile ? await upload(authFile, "authorizations") : null;

      const { error } = await supabase.from("members").insert({
        tenant_id: tenant.id,
        full_name: form.full_name,
        address: form.address || null,
        birth_date: form.birth_date || null,
        rg: form.rg || null,
        cpf: form.cpf || null,
        phone: form.phone || null,
        email: form.email || null,
        orixa: form.orixa || null,
        cargo: (form.cargo as any) || null,
        is_minor: isMinor,
        guardian_name: isMinor ? form.guardian_name : null,
        guardian_phone: isMinor ? form.guardian_phone : null,
        authorization_file_url,
        photo_url,
        notes: form.notes || null,
      });
      if (error) throw error;
      toast.success("Membro cadastrado!");
      nav({ to: "/membros" });
    } catch (err: any) {
      toast.error(err.message ?? "Erro ao cadastrar");
    } finally {
      setLoading(false);
    }
  };

  const set = (k: string) => (e: any) => setForm((f) => ({ ...f, [k]: e.target?.value ?? e }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/membros" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
      </Link>
      <h1 className="font-display text-4xl text-primary">Novo membro</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Dados pessoais</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo *" className="sm:col-span-2">
              <Input value={form.full_name} onChange={set("full_name")} required />
            </Field>
            <Field label="Data de nascimento">
              <Input type="date" value={form.birth_date} onChange={set("birth_date")} />
            </Field>
            <Field label="Telefone">
              <Input value={form.phone} onChange={set("phone")} />
            </Field>
            <Field label="RG"><Input value={form.rg} onChange={set("rg")} /></Field>
            <Field label="CPF"><Input value={form.cpf} onChange={set("cpf")} /></Field>
            <Field label="E-mail" className="sm:col-span-2">
              <Input type="email" value={form.email} onChange={set("email")} />
            </Field>
            <Field label="Endereço" className="sm:col-span-2">
              <Input value={form.address} onChange={set("address")} />
            </Field>
            <Field label="Foto do membro" className="sm:col-span-2">
              <Input type="file" accept="image/*" capture="environment" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
              <p className="mt-1 text-xs text-muted-foreground">No celular, este campo abre a câmera para tirar a foto.</p>
            </Field>
          </CardContent>
        </Card>

        {isMinor && (
          <Card className="border-accent">
            <CardHeader>
              <CardTitle className="text-accent-foreground">Menor de idade — dados do responsável</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome do responsável *">
                <Input value={form.guardian_name} onChange={set("guardian_name")} required />
              </Field>
              <Field label="Telefone do responsável *">
                <Input value={form.guardian_phone} onChange={set("guardian_phone")} required />
              </Field>
              <Field label="Autorização assinada (foto ou PDF) *" className="sm:col-span-2">
                <Input type="file" accept="image/*" capture="environment" onChange={(e) => setAuthFile(e.target.files?.[0] ?? null)} />
                <Input className="mt-2" type="file" accept="image/*,application/pdf" onChange={(e) => setAuthFile(e.target.files?.[0] ?? null)} />
                <p className="mt-1 text-xs text-muted-foreground">No celular, use o primeiro campo para abrir a câmera ou o segundo para anexar arquivo.</p>
              </Field>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader><CardTitle>Dados espirituais</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Orixá de cabeça">
              <Select value={form.orixa} onValueChange={(v) => set("orixa")(v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{ORIXAS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Cargo">
              <Select value={form.cargo} onValueChange={(v) => set("cargo")(v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{CARGOS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Observações" className="sm:col-span-2">
              <Textarea value={form.notes} onChange={set("notes")} rows={3} />
            </Field>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => nav({ to: "/membros" })}>Cancelar</Button>
          <Button type="submit" disabled={loading}>{loading ? "Salvando..." : "Cadastrar membro"}</Button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children, className }: any) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}
