import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import { Flame } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      throw redirect({ to: "/login" });
    }
  },
  component: AuthGate,
});

function AuthGate() {
  const { loading, session, tenant, tenants } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-spirit">
        <Flame className="h-8 w-8 animate-pulse text-primary" />
      </div>
    );
  }

  if (!session) {
    if (typeof window !== "undefined") window.location.href = "/login";
    return null;
  }

  if (!tenant && tenants.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-spirit p-6">
        <div className="max-w-md rounded-lg border bg-card p-8 text-center shadow-sm">
          <Flame className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-4 font-display text-2xl">Nenhum terreiro vinculado</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Sua conta ainda não foi vinculada a um terreiro. Entre em contato com o administrador.
          </p>
        </div>
      </div>
    );
  }

  return <AppLayout />;
}
