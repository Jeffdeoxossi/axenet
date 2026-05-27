import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Trash2, Mail, Phone, MapPin, Calendar, Pencil } from "lucide-react";
import { cargoLabel, calcAge } from "@/lib/constants";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/membros/$id/")({
  component: MemberDetailPage,
});

function MemberDetailPage() {
  const { id } = Route.useParams();
  const { tenant, isAdmin } = useAuth();
  const nav = useNavigate();
  const [member, setMember] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    supabase.from("members").select("*").eq("id", id).maybeSingle()
      .then(({ data }) => { setMember(data); setLoading(false); });
  }, [id, tenant]);

  const handleDelete = async () => {
    if (!confirm("Tem certeza que deseja remover este membro?")) return;
    const { error } = await supabase.from("members").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Membro removido"); nav({ to: "/membros" }); }
  };

  if (loading) return <p className="text-muted-foreground">Carregando...</p>;
  if (!member) return <p className="text-muted-foreground">Membro não encontrado.</p>;

  const age = calcAge(member.birth_date);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/membros" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
      </Link>

      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-6 sm:flex-row">
            <div className="h-32 w-32 shrink-0 overflow-hidden rounded-lg bg-secondary">
              {member.photo_url ? (
                <img src={member.photo_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-5xl text-muted-foreground">
                  {member.full_name[0]}
                </div>
              )}
            </div>
            <div className="flex-1">
              <h1 className="font-display text-3xl text-primary">{member.full_name}</h1>
              <div className="mt-2 flex flex-wrap gap-2">
                {member.cargo && <Badge>{cargoLabel(member.cargo)}</Badge>}
                {member.orixa && <Badge variant="outline" className="border-accent">{member.orixa}</Badge>}
                {member.is_minor && <Badge variant="destructive">Menor de idade</Badge>}
              </div>
              <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                {member.email && <Info icon={Mail} text={member.email} />}
                {member.phone && <Info icon={Phone} text={member.phone} />}
                {member.address && <Info icon={MapPin} text={member.address} />}
                {member.birth_date && (
                  <Info icon={Calendar} text={`${new Date(member.birth_date).toLocaleDateString("pt-BR")} (${age} anos)`} />
                )}
              </dl>
            </div>
          </div>
        </CardContent>
      </Card>

      {(member.rg || member.cpf) && (
        <Card><CardHeader><CardTitle>Documentos</CardTitle></CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2 text-sm">
            {member.rg && <div><span className="text-muted-foreground">RG:</span> {member.rg}</div>}
            {member.cpf && <div><span className="text-muted-foreground">CPF:</span> {member.cpf}</div>}
          </CardContent>
        </Card>
      )}

      {member.is_minor && (
        <Card><CardHeader><CardTitle>Responsável</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div>{member.guardian_name}</div>
            <div className="text-muted-foreground">{member.guardian_phone}</div>
            {member.authorization_file_url && (
              <p className="text-xs text-muted-foreground mt-2">Autorização arquivada.</p>
            )}
          </CardContent>
        </Card>
      )}

      {member.notes && (
        <Card><CardHeader><CardTitle>Observações</CardTitle></CardHeader>
          <CardContent className="text-sm whitespace-pre-wrap">{member.notes}</CardContent>
        </Card>
      )}

      {isAdmin && (
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" asChild>
            <Link to="/membros/$id/editar" params={{ id }}>
              <Pencil className="mr-2 h-4 w-4" /> Editar
            </Link>
          </Button>
          <Button variant="destructive" onClick={handleDelete}>
            <Trash2 className="mr-2 h-4 w-4" /> Remover membro
          </Button>
        </div>
      )}
    </div>
  );
}

function Info({ icon: Icon, text }: any) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span>{text}</span>
    </div>
  );
}
