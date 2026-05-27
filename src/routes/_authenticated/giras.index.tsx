import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Calendar as CalIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/giras/")({
  component: GirasListPage,
});

function GirasListPage() {
  const { tenant, isAdmin } = useAuth();
  const [giras, setGiras] = useState<any[]>([]);

  useEffect(() => {
    if (!tenant) return;
    supabase.from("giras").select("*").eq("tenant_id", tenant.id).order("date", { ascending: false })
      .then(({ data }) => setGiras(data ?? []));
  }, [tenant]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-primary">Giras</h1>
          <p className="text-muted-foreground">Calendário e organização das giras</p>
        </div>
        {isAdmin && (
          <Button asChild>
            <Link to="/giras/nova"><Plus className="mr-2 h-4 w-4" /> Nova gira</Link>
          </Button>
        )}
      </div>

      {giras.length === 0 ? (
        <Card className="p-12 text-center">
          <CalIcon className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-muted-foreground">Nenhuma gira cadastrada ainda.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {giras.map((g) => (
            <Link key={g.id} to="/giras/$id" params={{ id: g.id }}>
              <Card className="transition-all hover:border-accent hover:shadow-md">
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <div className="font-display text-xl">{g.name}</div>
                    {g.description && <p className="mt-1 text-sm text-muted-foreground line-clamp-1">{g.description}</p>}
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-primary">
                      {new Date(g.date).toLocaleDateString("pt-BR")}
                    </div>
                    {g.time && <div className="text-sm text-muted-foreground">{g.time.slice(0, 5)}</div>}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
