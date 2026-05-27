import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Search } from "lucide-react";
import { CARGOS, ORIXAS, cargoLabel } from "@/lib/constants";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/membros/")({
  component: MembrosListPage,
});

type Member = {
  id: string; full_name: string; cargo: string | null; orixa: string | null;
  phone: string | null; email: string | null; photo_url: string | null;
};

function MembrosListPage() {
  const { tenant, isAdmin } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [cargoFilter, setCargoFilter] = useState<string>("all");
  const [orixaFilter, setOrixaFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    setLoading(true);
    supabase.from("members").select("id, full_name, cargo, orixa, phone, email, photo_url")
      .eq("tenant_id", tenant.id).order("full_name")
      .then(({ data }) => { setMembers((data as Member[]) ?? []); setLoading(false); });
  }, [tenant]);

  const filtered = useMemo(() => members.filter((m) => {
    const s = search.toLowerCase();
    if (s && !m.full_name.toLowerCase().includes(s) && !m.email?.toLowerCase().includes(s)) return false;
    if (cargoFilter !== "all" && m.cargo !== cargoFilter) return false;
    if (orixaFilter !== "all" && m.orixa !== orixaFilter) return false;
    return true;
  }), [members, search, cargoFilter, orixaFilter]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-primary">Membros</h1>
          <p className="text-muted-foreground">Gestão de membros do terreiro</p>
        </div>
        {isAdmin && (
          <Button asChild>
            <Link to="/membros/novo"><Plus className="mr-2 h-4 w-4" /> Novo membro</Link>
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar por nome ou e-mail..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={cargoFilter} onValueChange={setCargoFilter}>
            <SelectTrigger className="min-w-[180px]"><SelectValue placeholder="Cargo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os cargos</SelectItem>
              {CARGOS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={orixaFilter} onValueChange={setOrixaFilter}>
            <SelectTrigger className="min-w-[160px]"><SelectValue placeholder="Orixá" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os orixás</SelectItem>
              {ORIXAS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {loading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">Nenhum membro encontrado.</p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <Link key={m.id} to="/membros/$id" params={{ id: m.id }}>
              <Card className="p-4 transition-all hover:border-accent hover:shadow-md">
                <div className="flex items-start gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-secondary">
                    {m.photo_url ? (
                      <img src={m.photo_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-display text-xl text-muted-foreground">
                        {m.full_name[0]}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{m.full_name}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {m.cargo && <Badge variant="secondary" className="text-[10px]">{cargoLabel(m.cargo)}</Badge>}
                      {m.orixa && <Badge variant="outline" className="text-[10px] border-accent text-accent-foreground">{m.orixa}</Badge>}
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
