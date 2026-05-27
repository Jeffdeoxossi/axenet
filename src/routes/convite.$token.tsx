import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getInvite, acceptInvite } from "@/lib/invites.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Flame, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/convite/$token")({
  component: ConvitePage,
});

function ConvitePage() {
  const { token } = Route.useParams();
  const nav = useNavigate();
  const fetchInvite = useServerFn(getInvite);
  const submitInvite = useServerFn(acceptInvite);

  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState<Awaited<ReturnType<typeof getInvite>> | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchInvite({ data: { token } })
      .then((res) => {
        setInfo(res);
        if (res.ok && res.invite.email) setEmail(res.invite.email);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("As senhas não conferem");
      return;
    }
    setSubmitting(true);
    try {
      await submitInvite({ data: { token, email, password } });
      toast.success("Conta criada! Entrando...");
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      nav({ to: "/" });
    } catch (err: any) {
      toast.error(err.message ?? "Erro ao aceitar o convite");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-spirit">
        <Flame className="h-8 w-8 animate-pulse text-primary" />
      </div>
    );
  }

  if (!info?.ok) {
    const reason =
      info?.reason === "expired" ? "Este convite expirou."
      : info?.reason === "used" ? "Este convite já foi utilizado."
      : "Convite inválido ou não encontrado.";
    return (
      <div className="flex min-h-screen items-center justify-center bg-spirit p-4">
        <div className="max-w-md rounded-xl border bg-card p-8 text-center shadow-xl">
          <XCircle className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="mt-4 font-display text-2xl">Ops!</h1>
          <p className="mt-2 text-sm text-muted-foreground">{reason}</p>
          <p className="mt-1 text-xs text-muted-foreground">Peça um novo convite ao administrador do terreiro.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-spirit p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl gradient-wine-gold shadow-lg">
            <Flame className="h-8 w-8 text-white" />
          </div>
          <h1 className="font-display text-3xl text-primary">AxéNet</h1>
          {info.tenant && (
            <p className="mt-1 text-sm text-muted-foreground">{info.tenant.name}</p>
          )}
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-xl">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            <h2 className="font-display text-xl">Você foi convidado(a)</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Olá, <strong>{info.invite.full_name}</strong>! Defina seu acesso para entrar no sistema.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="password">Senha</Label>
              <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="confirm">Confirmar senha</Label>
              <Input id="confirm" type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Criando conta..." : "Aceitar convite e entrar"}
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Saravá! 🙏
        </p>
      </div>
    </div>
  );
}
