-- Helpers for stable permission checks
CREATE OR REPLACE FUNCTION public.can_manage_user(_manager_id uuid, _target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin(_manager_id)
    OR EXISTS (
      SELECT 1
      FROM public.user_roles manager_role
      JOIN public.user_roles target_role
        ON target_role.tenant_id = manager_role.tenant_id
      WHERE manager_role.user_id = _manager_id
        AND manager_role.role = 'admin'
        AND manager_role.tenant_id IS NOT NULL
        AND target_role.user_id = _target_user_id
    );
$$;

CREATE OR REPLACE FUNCTION public.can_assign_role(_manager_id uuid, _tenant_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN public.is_super_admin(_manager_id) THEN true
    WHEN _tenant_id IS NOT NULL AND _role IN ('admin', 'member') THEN public.has_role(_manager_id, _tenant_id, 'admin')
    ELSE false
  END;
$$;

-- Replace profile policies so admins can manage visible users safely
DROP POLICY IF EXISTS "profiles_self_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;

CREATE POLICY "profiles_select_own_or_managed"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid() OR public.can_manage_user(auth.uid(), id));

CREATE POLICY "profiles_update_own_or_managed"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid() OR public.can_manage_user(auth.uid(), id))
WITH CHECK (id = auth.uid() OR public.can_manage_user(auth.uid(), id));

CREATE POLICY "profiles_self_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Replace user role policies to enforce hierarchy and multi-terreiro assignment
DROP POLICY IF EXISTS "user_roles_self_select" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_admin_manage" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_select_own_or_managed" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_insert_assignable" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_update_assignable" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_delete_assignable" ON public.user_roles;

CREATE POLICY "user_roles_select_own_or_managed"
ON public.user_roles
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_super_admin(auth.uid())
  OR public.is_tenant_admin(auth.uid(), tenant_id)
);

CREATE POLICY "user_roles_insert_assignable"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (public.can_assign_role(auth.uid(), tenant_id, role));

CREATE POLICY "user_roles_update_assignable"
ON public.user_roles
FOR UPDATE
TO authenticated
USING (public.can_assign_role(auth.uid(), tenant_id, role))
WITH CHECK (public.can_assign_role(auth.uid(), tenant_id, role));

CREATE POLICY "user_roles_delete_assignable"
ON public.user_roles
FOR DELETE
TO authenticated
USING (public.can_assign_role(auth.uid(), tenant_id, role));

-- One effective role per user per tenant/global scope
DROP INDEX IF EXISTS public.user_roles_one_role_per_user_tenant;
CREATE UNIQUE INDEX user_roles_one_role_per_user_tenant
ON public.user_roles (user_id, COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid));