import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

export type Tenant = {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  color_primary: string;
  color_accent: string;
  address: string | null;
  phone: string | null;
  owner_name: string | null;
};

export type Role = "super_admin" | "admin" | "member";

type AuthContextType = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  tenant: Tenant | null;
  tenants: Tenant[];
  roles: { tenant_id: string | null; role: Role }[];
  isAdmin: boolean;
  isSuperAdmin: boolean;
  setTenantId: (id: string) => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

const ACTIVE_TENANT_KEY = "axenet_active_tenant";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [roles, setRoles] = useState<{ tenant_id: string | null; role: Role }[]>([]);
  const [activeTenantId, setActiveTenantIdState] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem(ACTIVE_TENANT_KEY) : null
  );

  const loadTenantData = async (userId: string) => {
    const { data: rolesData } = await supabase
      .from("user_roles")
      .select("tenant_id, role")
      .eq("user_id", userId);
    setRoles((rolesData as any) ?? []);

    const { data: tenantsData } = await supabase
      .from("tenants")
      .select("*")
      .order("name");
    const list = (tenantsData as Tenant[]) ?? [];
    setTenants(list);

    if (list.length > 0) {
      const stored = typeof window !== "undefined" ? localStorage.getItem(ACTIVE_TENANT_KEY) : null;
      const valid = stored && list.find((t) => t.id === stored);
      if (!valid) {
        setActiveTenantIdState(list[0].id);
        if (typeof window !== "undefined") localStorage.setItem(ACTIVE_TENANT_KEY, list[0].id);
      } else {
        setActiveTenantIdState(stored);
      }
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      if (sess?.user) {
        setTimeout(() => loadTenantData(sess.user.id), 0);
      } else {
        setTenants([]);
        setRoles([]);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        loadTenantData(data.session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const tenant = tenants.find((t) => t.id === activeTenantId) ?? null;
  const isSuperAdmin = roles.some((r) => r.role === "super_admin");
  const isAdmin =
    isSuperAdmin ||
    (tenant && roles.some((r) => r.tenant_id === tenant.id && r.role === "admin")) ||
    false;

  // Apply tenant theme colors
  useEffect(() => {
    if (!tenant || typeof document === "undefined") return;
    // Could apply CSS variables here based on tenant.color_primary
  }, [tenant]);

  const value: AuthContextType = {
    session,
    user: session?.user ?? null,
    loading,
    tenant,
    tenants,
    roles,
    isAdmin,
    isSuperAdmin,
    setTenantId: (id) => {
      setActiveTenantIdState(id);
      if (typeof window !== "undefined") localStorage.setItem(ACTIVE_TENANT_KEY, id);
    },
    refresh: async () => {
      if (session?.user) await loadTenantData(session.user.id);
    },
    signOut: async () => {
      await supabase.auth.signOut();
      if (typeof window !== "undefined") localStorage.removeItem(ACTIVE_TENANT_KEY);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
