import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/giras/$id")({
  component: GiraDetail,
});

const ROLE_LABELS: Record<string, string> = {
  cambone_id: "Cambone responsável",
  porteira1_id: "Porteira 1",
  porteira2_id: "Porteira 2",
  defumacao_id: "Defumação",
  fichas_id: "Fichas",
  altar_id: "Altar",
  dirigente_id: "Dirigente da gira",
};

function GiraDetail() {
  const { id } = Route.useParams();
  const { tenant, isAdmin } = useAuth();
  const nav = useNavigate();
  const [gira, setGira] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!tenant) return;
    const [g, m, a] = await Promise.all([
      supabase.from("giras").select("*").eq("id", id).maybeSingle(),
      supabase.from("members").select("id, full_name, cargo").eq("tenant_id", tenant.id).order("full_name"),
      supabase.from("attendance").select("member_id, present").eq("gira_id", id),
    ]);
    setGira(g.data);
    setMembers(m.data ?? []);
    const attMap: Record<string, boolean> = {};
    (a.data ?? []).forEach((row: any) => { attMap[row.member_id] = row.present; });
    setAttendance(attMap);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id, tenant]);

  const toggle = async (memberId: string) => {
    const next = !attendance[memberId];
    setAttendance({ ...attendance, [memberId]: next });
    await supabase.from("attendance").upsert(
      { gira_id: id, member_id: memberId, present: next },
      { onConflict: "gira_id,member_id" }
    );
  };

  const handleDelete = async () => {
    if (!confirm("Excluir esta gira?")) return;
    const { error } = await supabase.from("giras").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Gira removida"); nav({ to: "/giras" }); }
  };

  if (loading) return <p className="text-muted-foreground">Carregando...</p>;
  if (!gira) return <p>Gira não encontrada.</p>;

  const responsibleNames: Record<string, string> = {};
  Object.keys(ROLE_LABELS).forEach((k) => {
    const m = members.find((x) => x.id === gira[k]);
    if (m) responsibleNames[k] = m.full_name;
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/giras" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
      </Link>

      <Card>
        <CardContent className="p-6">
          <h1 className="font-display text-4xl text-primary">{gira.name}</h1>
          <div className="mt-1 text-muted-foreground">
            {new Date(gira.date).toLocaleDateString("pt-BR", { dateStyle: "full" })}
            {gira.time && ` · ${gira.time.slice(0, 5)}`}
          </div>
          {gira.description && <p className="mt-3 whitespace-pre-wrap">{gira.description}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Responsáveis</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {Object.entries(ROLE_LABELS).map(([k, label]) => (
            <div key={k} className="rounded-md border p-3">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
              <div className="mt-1 font-medium">{responsibleNames[k] ?? "—"}</div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Lista de presença</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-1 sm:grid-cols-2">
            {members.map((m) => (
              <label key={m.id} className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-muted">
                <Checkbox
                  checked={!!attendance[m.id]}
                  onCheckedChange={() => isAdmin && toggle(m.id)}
                  disabled={!isAdmin}
                />
                <span className="flex-1">{m.full_name}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end">
          <Button variant="destructive" onClick={handleDelete}>
            <Trash2 className="mr-2 h-4 w-4" /> Excluir gira
          </Button>
        </div>
      )}
    </div>
  );
}
