import { Link, Outlet, useNavigate, useLocation } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard, Users, Calendar, Megaphone, Settings,
  UserCog, Building2, LogOut, Menu, Flame, X, Wallet, Receipt, Tag,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Painel" },
  { to: "/membros", icon: Users, label: "Membros" },
  { to: "/giras", icon: Calendar, label: "Giras" },
  { to: "/avisos", icon: Megaphone, label: "Avisos" },
];

const adminItems = [
  { to: "/financeiro", icon: Wallet, label: "Pataco da Casa" },
  { to: "/financeiro/mensalidades", icon: Receipt, label: "Mensalidades" },
  { to: "/financeiro/categorias", icon: Tag, label: "Categorias" },
  { to: "/usuarios", icon: UserCog, label: "Usuários" },
  { to: "/configuracoes", icon: Settings, label: "Configurações" },
];

const superItems = [
  { to: "/terreiros", icon: Building2, label: "Terreiros" },
];

export function AppLayout() {
  const { tenant, tenants, setTenantId, isAdmin, isSuperAdmin, user, signOut } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    nav({ to: "/login" });
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="border-b border-sidebar-border px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-wine-gold">
            <Flame className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="font-display text-xl leading-none text-gold">AxéNet</div>
            <div className="mt-1 text-[10px] uppercase tracking-widest text-sidebar-foreground/60">
              Gestão de Terreiros
            </div>
          </div>
        </div>
      </div>

      {tenants.length > 1 && tenant && (
        <div className="border-b border-sidebar-border p-4">
          <Select value={tenant.id} onValueChange={setTenantId}>
            <SelectTrigger className="bg-sidebar-accent border-sidebar-border text-sidebar-foreground">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tenants.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {tenant && (
        <div className="border-b border-sidebar-border px-6 py-4">
          <div className="text-[10px] uppercase tracking-widest text-sidebar-foreground/60">Terreiro</div>
          <div className="mt-1 font-display text-base leading-snug text-sidebar-foreground">
            {tenant.name}
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const active = loc.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        {isAdmin && (
          <>
            <div className="pt-4 pb-1 px-3 text-[10px] uppercase tracking-widest text-sidebar-foreground/40">
              Administração
            </div>
            {adminItems.map((item) => {
              const active = loc.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </>
        )}

        {isSuperAdmin && (
          <>
            <div className="pt-4 pb-1 px-3 text-[10px] uppercase tracking-widest text-sidebar-foreground/40">
              Super Admin
            </div>
            {superItems.map((item) => {
              const active = loc.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3 truncate text-xs text-sidebar-foreground/60">
          {user?.email}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          className="w-full border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <LogOut className="mr-2 h-4 w-4" /> Sair
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 md:block">
        <div className="fixed inset-y-0 w-64">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile sidebar */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64">
            <SidebarContent />
          </div>
          <button
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white p-2 text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      <div className="flex flex-1 flex-col md:pl-64">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
          <button onClick={() => setOpen(true)} className="rounded-md p-2 hover:bg-muted">
            <Menu className="h-5 w-5" />
          </button>
          <div className="font-display text-lg text-primary">AxéNet</div>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
