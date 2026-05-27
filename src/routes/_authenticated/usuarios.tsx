import { createFileRoute } from "@tanstack/react-router";
import { useAuth, type Tenant, type Role } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Copy, Send, UserPlus, Link2, Trash2, MessageCircle, Pencil, ShieldAlert, UserCog } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { createUser } from "@/lib/users.functions";

export const Route = createFileRoute("/_authenticated/usuarios")({
  component: UsuariosPage,
});

type TenantRole = "admin" | "member";

type UserRoleRow = {
  id: string;
  user_id: string;
  tenant_id: string | null;
  role: Role;
};

type ManagedUser = {
  user_id: string;
  name: string;
  roles: UserRoleRow[];
};

type Invite = {
  id: string;
  token: string;
  tenant_id: string;
  full_name: string;
  phone: string | null;
  role: TenantRole | "super_admin";
  expires_at: string;
  used_at: string | null;
  created_at: string;
};

const roleLabel: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Administrador",
  member: "Usuário comum",
};

function UsuariosPage() {
  const { tenant, tenants, roles, isAdmin, isSuperAdmin, user, refresh } = useAuth();
  const [rows, setRows] = useState<ManagedUser[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);

  const manageableTenants = useMemo(() => {
    if (isSuperAdmin) return tenants;
    const adminTenantIds = new Set(
      roles.filter((r) => r.role === "admin" && r.tenant_id).map((r) => r.tenant_id),
    );
    return tenants.filter((t) => adminTenantIds.has(t.id));
  }, [isSuperAdmin, roles, tenants]);

  const tenantById = useMemo(
    () => Object.fromEntries(tenants.map((t) => [t.id, t] as const)),
    [tenants],
  );

  const load = async () => {
    if (!isAdmin) {
      setLoading(false);
      setRows([]);
      setInvites([]);
      return;
    }

    setLoading(true);
    try {
      let rolesQuery = supabase
        .from("user_roles")
        .select("id, user_id, tenant_id, role")
        .order("created_at", { ascending: false });

      if (!isSuperAdmin) {
        const tenantIds = manageableTenants.map((t) => t.id);
        if (tenantIds.length === 0) {
          setRows([]);
          setInvites([]);
          return;
        }
        rolesQuery = rolesQuery.in("tenant_id", tenantIds);
      }

      const { data: roleRows, error: rolesError } = await rolesQuery;
      if (rolesError) throw rolesError;

      const userIds = [...new Set((roleRows ?? []).map((r: any) => r.user_id))];
      let profById: Record<string, any> = {};
      if (userIds.length > 0) {
        const { data: profs, error: profilesError } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", userIds);
        if (profilesError) throw profilesError;
        profById = Object.fromEntries((profs ?? []).map((p: any) => [p.id, p]));
      }

      const grouped: Record<string, ManagedUser> = {};
      (roleRows ?? []).forEach((r: any) => {
        if (!grouped[r.user_id]) {
          grouped[r.user_id] = {
            user_id: r.user_id,
            name: profById[r.user_id]?.full_name ?? r.user_id,
            roles: [],
          };
        }
        grouped[r.user_id].roles.push(r as UserRoleRow);
      });
      setRows(Object.values(grouped));

      let invitesQuery = supabase
        .from("invites")
        .select("id, token, tenant_id, full_name, phone, role, expires_at, used_at, created_at")
        .order("created_at", { ascending: false });

      if (!isSuperAdmin) {
        invitesQuery = invitesQuery.in("tenant_id", manageableTenants.map((t) => t.id));
      }

      const { data: invs, error: invitesError } = await invitesQuery;
      if (invitesError) throw invitesError;
      setInvites((invs as Invite[]) ?? []);
    } catch (err: any) {
      toast.error(err.message ?? "Erro ao carregar usuários");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [tenant?.id, isAdmin, isSuperAdmin, manageableTenants.length]);

  if (!isAdmin) {
    return (
      <Card className="mx-auto max-w-md p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-2xl">Acesso restrito</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Apenas administradores podem gerenciar usuários.
        </p>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl text-primary">Usuários</h1>
          <p className="text-muted-foreground">Convide membros, edite dados e controle acessos por terreiro</p>
        </div>
        {manageableTenants.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <CreateUserDialog
              defaultTenantId={tenant?.id ?? manageableTenants[0].id}
              availableTenants={manageableTenants}
              canCreateSuper={isSuperAdmin}
              onCreated={load}
            />
            <InviteDialog
              defaultTenantId={tenant?.id ?? manageableTenants[0].id}
              availableTenants={manageableTenants}
              onCreated={load}
            />
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Membros com acesso</CardTitle>
          <CardDescription>Pessoas que já conseguem entrar no sistema</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Carregando usuários...</p>
          ) : rows.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Nenhum usuário vinculado ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left">
                  <tr>
                    <th className="p-3">Nome</th>
                    <th className="p-3">Permissões</th>
                    <th className="p-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.user_id} className="border-t align-top">
                      <td className="p-3 font-medium">{r.name}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1.5">
                          {r.roles.map((x) => (
                            <Badge key={x.id} variant={x.role === "member" ? "secondary" : "default"}>
                              {x.role === "super_admin"
                                ? roleLabel[x.role]
                                : `${roleLabel[x.role]} · ${x.tenant_id ? tenantById[x.tenant_id]?.name ?? "Terreiro" : "Global"}`}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        <EditUserDialog
                          row={r}
                          tenants={manageableTenants}
                          canManageSuper={isSuperAdmin}
                          currentUserId={user?.id ?? ""}
                          onSaved={async () => { await load(); await refresh(); }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Convites</CardTitle>
          <CardDescription>Links gerados para novos acessos</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {invites.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Nenhum convite gerado.</p>
          ) : (
            <div className="space-y-3 p-4">
              {invites.map((inv) => (
                <InviteRow key={inv.id} invite={inv} tenantName={tenantById[inv.tenant_id]?.name} onChanged={load} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EditUserDialog({
  row,
  tenants,
  canManageSuper,
  currentUserId,
  onSaved,
}: {
  row: ManagedUser;
  tenants: Tenant[];
  canManageSuper: boolean;
  currentUserId: string;
  onSaved: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(row.name);
  const [saving, setSaving] = useState(false);
  const [isSuper, setIsSuper] = useState(row.roles.some((r) => r.role === "super_admin"));
  const [tenantRoles, setTenantRoles] = useState<Record<string, TenantRole>>(() => {
    const next: Record<string, TenantRole> = {};
    row.roles.forEach((r) => {
      if (r.tenant_id && (r.role === "admin" || r.role === "member")) next[r.tenant_id] = r.role;
    });
    return next;
  });

  const reset = () => {
    setName(row.name);
    setIsSuper(row.roles.some((r) => r.role === "super_admin"));
    const next: Record<string, TenantRole> = {};
    row.roles.forEach((r) => {
      if (r.tenant_id && (r.role === "admin" || r.role === "member")) next[r.tenant_id] = r.role;
    });
    setTenantRoles(next);
  };

  const toggleTenant = (tenantId: string, checked: boolean) => {
    setTenantRoles((current) => {
      const next = { ...current };
      if (checked) next[tenantId] = next[tenantId] ?? "member";
      else delete next[tenantId];
      return next;
    });
  };

  const save = async () => {
    if (!name.trim()) {
      toast.error("Informe o nome do usuário");
      return;
    }

    if (row.user_id === currentUserId && canManageSuper && !isSuper) {
      toast.error("Você não pode remover seu próprio acesso de Super Admin.");
      return;
    }

    setSaving(true);
    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ full_name: name.trim() })
        .eq("id", row.user_id);
      if (profileError) throw profileError;

      let deleteQuery = supabase.from("user_roles").delete().eq("user_id", row.user_id);
      if (!canManageSuper) deleteQuery = deleteQuery.in("tenant_id", tenants.map((t) => t.id));
      const { error: deleteError } = await deleteQuery;
      if (deleteError) throw deleteError;

      const inserts: Array<{ user_id: string; tenant_id: string | null; role: Role }> = [];
      if (canManageSuper && isSuper) inserts.push({ user_id: row.user_id, tenant_id: null, role: "super_admin" });
      Object.entries(tenantRoles).forEach(([tenantId, role]) => {
        inserts.push({ user_id: row.user_id, tenant_id: tenantId, role });
      });

      if (inserts.length > 0) {
        const { error: insertError } = await supabase.from("user_roles").insert(inserts);
        if (insertError) throw insertError;
      }

      toast.success("Usuário atualizado");
      setOpen(false);
      await onSaved();
    } catch (err: any) {
      toast.error(err.message ?? "Erro ao atualizar usuário");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v) reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Pencil className="mr-1 h-3 w-3" /> Editar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar usuário</DialogTitle>
          <DialogDescription>Atualize o nome e os terreiros permitidos.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor={`user-name-${row.user_id}`}>Nome completo</Label>
            <Input id={`user-name-${row.user_id}`} value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          {canManageSuper && (
            <label className="flex items-start gap-3 rounded-md border p-3">
              <Checkbox checked={isSuper} onCheckedChange={(checked) => setIsSuper(checked === true)} />
              <span>
                <span className="block font-medium">Super Admin</span>
                <span className="block text-xs text-muted-foreground">Acesso global a todos os terreiros e usuários.</span>
              </span>
            </label>
          )}

          <div className="space-y-2">
            <Label>Permissões por terreiro</Label>
            {tenants.map((t) => {
              const selected = Boolean(tenantRoles[t.id]);
              return (
                <div key={t.id} className="rounded-md border p-3">
                  <div className="flex items-start gap-3">
                    <Checkbox checked={selected} onCheckedChange={(checked) => toggleTenant(t.id, checked === true)} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{t.name}</div>
                      {selected && (
                        <Select
                          value={tenantRoles[t.id]}
                          onValueChange={(value) => setTenantRoles((current) => ({ ...current, [t.id]: value as TenantRole }))}
                        >
                          <SelectTrigger className="mt-2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="member">Usuário comum</SelectItem>
                            <SelectItem value="admin">Administrador</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar alterações"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function buildInviteUrl(token: string) {
  if (typeof window === "undefined") return `/convite/${token}`;
  return `${window.location.origin}/convite/${token}`;
}

function buildWhatsAppLink(phone: string | null | undefined, message: string) {
  const onlyDigits = (phone ?? "").replace(/\D/g, "");
  const base = onlyDigits ? `https://wa.me/${onlyDigits}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}

function InviteRow({ invite, tenantName, onChanged }: { invite: Invite; tenantName?: string; onChanged: () => void }) {
  const url = buildInviteUrl(invite.token);
  const expired = new Date(invite.expires_at) < new Date();
  const status = invite.used_at ? "usado" : expired ? "expirado" : "pendente";

  const message =
    `Olá ${invite.full_name}! 🙏\n\n` +
    `Você foi convidado(a) para o sistema AxéNet${tenantName ? ` (${tenantName})` : ""}.\n` +
    `Clique no link para criar seu acesso:\n${url}\n\n` +
    `Saravá! 🔥`;

  const waLink = buildWhatsAppLink(invite.phone, message);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const remove = async () => {
    if (!confirm("Cancelar este convite?")) return;
    const { error } = await supabase.from("invites").delete().eq("id", invite.id);
    if (error) toast.error(error.message);
    else { toast.success("Convite removido"); onChanged(); }
  };

  return (
    <div className="rounded-lg border bg-background p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{invite.full_name}</span>
            <Badge variant="secondary" className="text-xs">{roleLabel[invite.role]}</Badge>
            {tenantName && <Badge variant="outline" className="text-xs">{tenantName}</Badge>}
            <Badge variant={status === "pendente" ? "default" : "outline"} className="text-xs">
              {status}
            </Badge>
          </div>
          {invite.phone && <div className="text-xs text-muted-foreground">{invite.phone}</div>}
          <div className="mt-2 flex items-center gap-1 truncate text-xs text-muted-foreground">
            <Link2 className="h-3 w-3 shrink-0" />
            <span className="truncate">{url}</span>
          </div>
        </div>

        {status === "pendente" && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={copyLink}>
              <Copy className="mr-1 h-3 w-3" /> Copiar
            </Button>
            <Button asChild size="sm">
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="mr-1 h-3 w-3" /> WhatsApp
              </a>
            </Button>
            <Button size="sm" variant="ghost" onClick={remove}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        )}
        {status !== "pendente" && (
          <Button size="sm" variant="ghost" onClick={remove}>
            <Trash2 className="h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  );
}

function InviteDialog({
  defaultTenantId,
  availableTenants,
  onCreated,
}: {
  defaultTenantId: string;
  availableTenants: Tenant[];
  onCreated: () => void;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [tenantId, setTenantId] = useState(defaultTenantId);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<TenantRole>("member");
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState<{ url: string; phone: string; tenantName: string } | null>(null);

  const selectedTenant = availableTenants.find((t) => t.id === tenantId) ?? availableTenants[0];

  const reset = () => {
    setTenantId(defaultTenantId);
    setName("");
    setPhone("");
    setRole("member");
    setGenerated(null);
  };

  const generateToken = () => {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  const create = async () => {
    if (!name.trim()) { toast.error("Informe o nome"); return; }
    if (!selectedTenant) { toast.error("Selecione um terreiro"); return; }
    setLoading(true);
    try {
      const token = generateToken();
      const { error } = await supabase.from("invites").insert({
        tenant_id: selectedTenant.id,
        token,
        full_name: name.trim(),
        phone: phone.trim() || null,
        role,
        created_by: user!.id,
      });
      if (error) throw error;
      const url = buildInviteUrl(token);
      setGenerated({ url, phone: phone.trim(), tenantName: selectedTenant.name });
      onCreated();
      toast.success("Convite gerado!");
    } catch (err: any) {
      toast.error(err.message ?? "Erro ao gerar convite");
    } finally {
      setLoading(false);
    }
  };

  const whatsappMessage = generated
    ? `Olá ${name}! 🙏\n\nVocê foi convidado(a) para o sistema AxéNet (${generated.tenantName}).\n` +
      `Clique no link para criar seu acesso:\n${generated.url}\n\nSaravá! 🔥`
    : "";

  const waLink = generated ? buildWhatsAppLink(generated.phone, whatsappMessage) : "#";

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button><UserPlus className="mr-2 h-4 w-4" /> Convidar membro</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Gerar link de acesso</DialogTitle>
          <DialogDescription>
            O convidado abre o link, define a senha e entra direto no sistema.
          </DialogDescription>
        </DialogHeader>

        {!generated ? (
          <div className="space-y-4">
            <div>
              <Label htmlFor="inv-name">Nome completo</Label>
              <Input id="inv-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Maria de Oxum" />
            </div>
            <div>
              <Label htmlFor="inv-phone">WhatsApp (com DDD e país)</Label>
              <Input id="inv-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ex.: 5511999998888" inputMode="tel" />
              <p className="mt-1 text-xs text-muted-foreground">Opcional. Use só números, começando com 55 (Brasil).</p>
            </div>
            <div>
              <Label>Terreiro</Label>
              <Select value={tenantId} onValueChange={setTenantId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {availableTenants.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Papel</Label>
              <Select value={role} onValueChange={(v) => setRole(v as TenantRole)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Usuário comum</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={create} disabled={loading}>
                {loading ? "Gerando..." : "Gerar link"}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <Label>Link de acesso</Label>
              <div className="mt-1 flex gap-2">
                <Input readOnly value={generated.url} onFocus={(e) => e.currentTarget.select()} />
                <Button variant="outline" size="icon" onClick={() => {
                  navigator.clipboard.writeText(generated.url);
                  toast.success("Copiado!");
                }}><Copy className="h-4 w-4" /></Button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Válido por 14 dias. Pode ser usado apenas uma vez.</p>
            </div>

            <Button asChild className="w-full">
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                <Send className="mr-2 h-4 w-4" />
                {generated.phone ? "Enviar pelo WhatsApp" : "Abrir WhatsApp e escolher contato"}
              </a>
            </Button>

            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Fechar</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CreateUserDialog({
  defaultTenantId,
  availableTenants,
  canCreateSuper,
  onCreated,
}: {
  defaultTenantId: string;
  availableTenants: Tenant[];
  canCreateSuper: boolean;
  onCreated: () => void;
}) {
  const createUserFn = useServerFn(createUser);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [tenantId, setTenantId] = useState(defaultTenantId);
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setName(""); setEmail(""); setPassword("");
    setRole("member"); setTenantId(defaultTenantId);
  };

  const submit = async () => {
    if (!name.trim()) { toast.error("Informe o nome"); return; }
    if (!email.trim()) { toast.error("Informe o e-mail"); return; }
    if (password.length < 6) { toast.error("Senha precisa de ao menos 6 caracteres"); return; }
    if (role !== "super_admin" && !tenantId) { toast.error("Selecione o terreiro"); return; }
    setLoading(true);
    try {
      await createUserFn({
        data: {
          email: email.trim(),
          password,
          full_name: name.trim(),
          role,
          tenant_id: role === "super_admin" ? null : tenantId,
        },
      });
      toast.success("Usuário cadastrado!");
      setOpen(false);
      reset();
      onCreated();
    } catch (err: any) {
      toast.error(err?.message ?? "Erro ao cadastrar usuário");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="outline"><UserCog className="mr-2 h-4 w-4" /> Cadastrar usuário</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cadastrar usuário</DialogTitle>
          <DialogDescription>Crie a conta diretamente, sem precisar de convite.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="cu-name">Nome completo</Label>
            <Input id="cu-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="cu-email">E-mail</Label>
            <Input id="cu-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="cu-pass">Senha inicial</Label>
            <Input id="cu-pass" type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" autoComplete="new-password" />
            <p className="mt-1 text-xs text-muted-foreground">O usuário pode alterar depois em "Esqueci a senha".</p>
          </div>
          <div>
            <Label>Papel</Label>
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Usuário comum</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
                {canCreateSuper && <SelectItem value="super_admin">Super Admin</SelectItem>}
              </SelectContent>
            </Select>
          </div>
          {role !== "super_admin" && (
            <div>
              <Label>Terreiro</Label>
              <Select value={tenantId} onValueChange={setTenantId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {availableTenants.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={loading}>{loading ? "Cadastrando..." : "Cadastrar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
