import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect, FormEvent } from "react";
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

export const Route = createFileRoute("/_authenticated/membros/$id/editar")({
  component: EditarMembroPage,
});

function EditarMembroPage() {
  const { id } = Route.useParams();
  const { tenant, isAdmin } = useAuth();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [form, setForm] = useState({
    full_name: "", address: "", birth_date: "", rg: "", cpf: "",
    phone: "", email: "", orixa: "", cargo: "",
    guardian_name: "", guardian_phone: "", notes: "",
  });
  const [currentPhoto, setCurrentPhoto] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [authFile, setAuthFile] = useState<File | null>(null);

  useEffect(() => {
    supabase.from("members").select("*").eq("id", id).maybeSingle()
      .then(({ data, error }) => {
        if (error) { toast.error(error.message); return; }
        if (!data) { toast.error("Membro não encontrado"); return; }
        setForm({
          full_name: data.full_name ?? "",
          address: data.address ?? "",
          birth_date: data.birth_date ?? "",
          rg: data.rg ?? "",
          cpf: data.cpf ?? "",
          phone: data.phone ?? "",
          email: data.email ?? "",
          orixa: data.orixa ?? "",
          cargo: data.cargo ?? "",
          guardian_name: data.guardian_name ?? "",
          guardian_phone: data.guardian_phone ?? "",
          notes: data.notes ?? "",
        });
        setCurrentPhoto(data.photo_url ?? null);
        setLoadingData(false);
      });
  }, [id]);

  const age = calcAge(form.birth_date);
  const isMinor = age !== null && age < 18;

  const upload = async (file: File, bucket: string) => {
    const ext = file.name.split(".").pop();
    const path = `${tenant!.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file);
    if (error) throw error;
    if (bucket === "authorizations") return path;
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setLoading(true);
    try {
      const photo_url = photo ? await upload(photo, "member-photos") : undefined;
      const authorization_file_url = authFile ? await upload(authFile, "authorizations") : undefined;

      const update: any = {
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
        notes: form.notes || null,
      };
      if (photo_url !== undefined) update.photo_url = photo_url;
      if (authorization_file_url !== undefined) update.authorization_file_url = authorization_file_url;

      const { error } = await supabase.from("members").update(update).eq("id", id);
      if (error) throw error;
      toast.success("Membro atualizado!");
      nav({ to: "/membros/$id", params: { id } });
    } catch (err: any) {
      toast.error(err.message ?? "Erro ao atualizar");
    } finally {
      setLoading(false);
    }
  };

  const set = (k: string) => (e: any) => setForm((f) => ({ ...f, [k]: e.target?.value ?? e }));

  if (!isAdmin) return <p className="text-muted-foreground">Você não tem permissão para editar.</p>;
  if (loadingData) return <p className="text-muted-foreground">Carregando...</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/membros/$id" params={{ id }} className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
      </Link>
      <h1 className="font-display text-4xl text-primary">Editar membro</h1>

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
              {currentPhoto && !photo && (
                <img src={currentPhoto} alt="" className="mb-2 h-24 w-24 rounded-lg object-cover" />
              )}
              <Input type="file" accept="image/*" capture="environment" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
              <p className="mt-1 text-xs text-muted-foreground">Deixe em branco para manter a foto atual.</p>
            </Field>
          </CardContent>
        </Card>

        {isMinor && (
          <Card className="border-accent">
            <CardHeader>
              <CardTitle className="text-accent-foreground">Menor de idade — responsável</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome do responsável *">
                <Input value={form.guardian_name} onChange={set("guardian_name")} required />
              </Field>
              <Field label="Telefone do responsável *">
                <Input value={form.guardian_phone} onChange={set("guardian_phone")} required />
              </Field>
              <Field label="Atualizar autorização (opcional)" className="sm:col-span-2">
                <Input type="file" accept="image/*,application/pdf" onChange={(e) => setAuthFile(e.target.files?.[0] ?? null)} />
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
          <Button type="button" variant="outline" onClick={() => nav({ to: "/membros/$id", params: { id } })}>Cancelar</Button>
          <Button type="submit" disabled={loading}>{loading ? "Salvando..." : "Salvar alterações"}</Button>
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
