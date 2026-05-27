import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/avisos")({
  component: AvisosPage,
});

function AvisosPage() {
  const { tenant, isAdmin, user } = useAuth();
  const [list, setList] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const load = () => {
    if (!tenant) return;
    supabase.from("announcements").select("*").eq("tenant_id", tenant.id).order("created_at", { ascending: false })
      .then(({ data }) => setList(data ?? []));
  };
  useEffect(load, [tenant]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    const { error } = await supabase.from("announcements").insert({
      tenant_id: tenant.id, title, body, author_id: user?.id,
    });
    if (error) toast.error(error.message);
    else { setTitle(""); setBody(""); toast.success("Aviso publicado"); load(); }
  };

  const remove = async (id: string) => {
    if (!confirm("Remover aviso?")) return;
    await supabase.from("announcements").delete().eq("id", id);
    load();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-4xl text-primary">Mural de avisos</h1>
        <p className="text-muted-foreground">Comunicados para os membros do terreiro</p>
      </div>

      {isAdmin && (
        <Card>
          <CardHeader><CardTitle>Novo aviso</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-3">
              <div>
                <Label className="mb-1.5 block">Título</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div>
                <Label className="mb-1.5 block">Mensagem</Label>
                <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} required />
              </div>
              <div className="flex justify-end">
                <Button type="submit">Publicar</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {list.length === 0 ? (
          <Card className="p-12 text-center"><p className="text-muted-foreground">Nenhum aviso publicado.</p></Card>
        ) : list.map((a) => (
          <Card key={a.id} className="border-l-4 border-l-accent">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="font-display text-xl text-primary">{a.title}</div>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{a.body}</p>
                  <div className="mt-2 text-xs text-muted-foreground">
                    {new Date(a.created_at).toLocaleString("pt-BR")}
                  </div>
                </div>
                {isAdmin && (
                  <Button size="icon" variant="ghost" onClick={() => remove(a.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
