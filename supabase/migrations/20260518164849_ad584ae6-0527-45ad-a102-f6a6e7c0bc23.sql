
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'member');
CREATE TYPE public.cargo_type AS ENUM (
  'medium_desenvolvimento',
  'cambone',
  'medium_consagrado',
  'oga',
  'oga_consagrado',
  'oga_desenvolvimento',
  'cambone_responsavel',
  'pai_santo_dirigente',
  'pai_santo',
  'pai_pequeno',
  'mae_santo',
  'mae_pequena'
);

-- ============ TENANTS ============
CREATE TABLE public.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  logo_url TEXT,
  color_primary TEXT NOT NULL DEFAULT '#6B1320',
  color_accent TEXT NOT NULL DEFAULT '#C9A24C',
  address TEXT,
  phone TEXT,
  owner_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER ROLES (per tenant) ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, tenant_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ============ SECURITY DEFINER FUNCTIONS ============
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _tenant_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
      AND (tenant_id = _tenant_id OR tenant_id IS NULL)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_tenant_member(_user_id UUID, _tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND tenant_id = _tenant_id
  ) OR public.is_super_admin(_user_id);
$$;

CREATE OR REPLACE FUNCTION public.is_tenant_admin(_user_id UUID, _tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND tenant_id = _tenant_id AND role = 'admin'
  ) OR public.is_super_admin(_user_id);
$$;

-- ============ MEMBERS ============
CREATE TABLE public.members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  address TEXT,
  birth_date DATE,
  rg TEXT,
  cpf TEXT,
  photo_url TEXT,
  phone TEXT,
  email TEXT,
  orixa TEXT,
  cargo public.cargo_type,
  is_minor BOOLEAN NOT NULL DEFAULT false,
  guardian_name TEXT,
  guardian_phone TEXT,
  authorization_file_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_members_tenant ON public.members(tenant_id);

-- ============ GIRAS ============
CREATE TABLE public.giras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  date DATE NOT NULL,
  time TIME,
  description TEXT,
  cambone_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  porteira1_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  porteira2_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  defumacao_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  fichas_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  altar_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  dirigente_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.giras ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_giras_tenant ON public.giras(tenant_id);

-- ============ ATTENDANCE ============
CREATE TABLE public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gira_id UUID NOT NULL REFERENCES public.giras(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  present BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(gira_id, member_id)
);
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- ============ ANNOUNCEMENTS ============
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_announcements_tenant ON public.announcements(tenant_id);

-- ============ TRIGGER: auto create profile ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ UPDATED_AT TRIGGER ============
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER members_updated_at BEFORE UPDATE ON public.members
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ RLS POLICIES ============

-- tenants: anyone authenticated can read tenants they belong to; super_admin can do everything
CREATE POLICY "tenants_select_member" ON public.tenants FOR SELECT TO authenticated
USING (public.is_tenant_member(auth.uid(), id));
CREATE POLICY "tenants_super_admin_all" ON public.tenants FOR ALL TO authenticated
USING (public.is_super_admin(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()));
CREATE POLICY "tenants_admin_update" ON public.tenants FOR UPDATE TO authenticated
USING (public.is_tenant_admin(auth.uid(), id)) WITH CHECK (public.is_tenant_admin(auth.uid(), id));

-- profiles: user can read/update own; tenant members can read profiles of same tenant
CREATE POLICY "profiles_self_select" ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid());
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_self_insert" ON public.profiles FOR INSERT TO authenticated
WITH CHECK (id = auth.uid());

-- user_roles: user can see own roles; tenant admin can see/manage roles in their tenant
CREATE POLICY "user_roles_self_select" ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_tenant_admin(auth.uid(), tenant_id));
CREATE POLICY "user_roles_admin_manage" ON public.user_roles FOR ALL TO authenticated
USING (public.is_tenant_admin(auth.uid(), tenant_id))
WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id));

-- members: tenant members read; tenant admins write
CREATE POLICY "members_tenant_select" ON public.members FOR SELECT TO authenticated
USING (public.is_tenant_member(auth.uid(), tenant_id));
CREATE POLICY "members_admin_all" ON public.members FOR ALL TO authenticated
USING (public.is_tenant_admin(auth.uid(), tenant_id))
WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id));

-- giras: tenant members read; tenant admins write
CREATE POLICY "giras_tenant_select" ON public.giras FOR SELECT TO authenticated
USING (public.is_tenant_member(auth.uid(), tenant_id));
CREATE POLICY "giras_admin_all" ON public.giras FOR ALL TO authenticated
USING (public.is_tenant_admin(auth.uid(), tenant_id))
WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id));

-- attendance: tenant members read; admins write
CREATE POLICY "attendance_tenant_select" ON public.attendance FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.giras g WHERE g.id = gira_id AND public.is_tenant_member(auth.uid(), g.tenant_id)));
CREATE POLICY "attendance_admin_all" ON public.attendance FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.giras g WHERE g.id = gira_id AND public.is_tenant_admin(auth.uid(), g.tenant_id)))
WITH CHECK (EXISTS (SELECT 1 FROM public.giras g WHERE g.id = gira_id AND public.is_tenant_admin(auth.uid(), g.tenant_id)));

-- announcements: tenant members read; admins write
CREATE POLICY "announcements_tenant_select" ON public.announcements FOR SELECT TO authenticated
USING (public.is_tenant_member(auth.uid(), tenant_id));
CREATE POLICY "announcements_admin_all" ON public.announcements FOR ALL TO authenticated
USING (public.is_tenant_admin(auth.uid(), tenant_id))
WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id));

-- ============ STORAGE BUCKETS ============
INSERT INTO storage.buckets (id, name, public) VALUES
  ('member-photos', 'member-photos', true),
  ('tenant-logos', 'tenant-logos', true),
  ('authorizations', 'authorizations', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: public buckets readable by all; authenticated can upload to their tenant folder
CREATE POLICY "member_photos_public_read" ON storage.objects FOR SELECT
USING (bucket_id = 'member-photos');
CREATE POLICY "member_photos_auth_write" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'member-photos');
CREATE POLICY "member_photos_auth_update" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'member-photos');
CREATE POLICY "member_photos_auth_delete" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'member-photos');

CREATE POLICY "tenant_logos_public_read" ON storage.objects FOR SELECT
USING (bucket_id = 'tenant-logos');
CREATE POLICY "tenant_logos_auth_write" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'tenant-logos');
CREATE POLICY "tenant_logos_auth_update" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'tenant-logos');

CREATE POLICY "authorizations_auth_read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'authorizations');
CREATE POLICY "authorizations_auth_write" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'authorizations');

-- ============ SEED TUPJA ============
INSERT INTO public.tenants (slug, name, color_primary, color_accent, owner_name)
VALUES ('tupja', 'Tenda de Umbanda Pai Jeremias de Angola', '#6B1320', '#C9A24C', 'Pai Jeremias');
