-- Safe parser for storage object paths that start with a tenant id
CREATE OR REPLACE FUNCTION public.storage_object_tenant_id(_name text)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SET search_path = public, storage
AS $$
DECLARE
  first_folder text;
BEGIN
  first_folder := (storage.foldername(_name))[1];
  RETURN first_folder::uuid;
EXCEPTION WHEN others THEN
  RETURN NULL;
END;
$$;

-- Harden member photo storage policies
DROP POLICY IF EXISTS "member_photos_public_read" ON storage.objects;
DROP POLICY IF EXISTS "member_photos_auth_read" ON storage.objects;
DROP POLICY IF EXISTS "member_photos_auth_write" ON storage.objects;
DROP POLICY IF EXISTS "member_photos_auth_update" ON storage.objects;
DROP POLICY IF EXISTS "member_photos_auth_delete" ON storage.objects;

CREATE POLICY "member_photos_auth_read"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'member-photos'
  AND public.is_tenant_member(auth.uid(), public.storage_object_tenant_id(name))
);

CREATE POLICY "member_photos_admin_write"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'member-photos'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
);

CREATE POLICY "member_photos_admin_update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'member-photos'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
)
WITH CHECK (
  bucket_id = 'member-photos'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
);

CREATE POLICY "member_photos_admin_delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'member-photos'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
);

-- Harden authorization document storage policies
DROP POLICY IF EXISTS "authorizations_auth_read" ON storage.objects;
DROP POLICY IF EXISTS "authorizations_auth_write" ON storage.objects;
DROP POLICY IF EXISTS "authorizations_admin_read" ON storage.objects;
DROP POLICY IF EXISTS "authorizations_admin_write" ON storage.objects;
DROP POLICY IF EXISTS "authorizations_admin_update" ON storage.objects;
DROP POLICY IF EXISTS "authorizations_admin_delete" ON storage.objects;

CREATE POLICY "authorizations_admin_read"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'authorizations'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
);

CREATE POLICY "authorizations_admin_write"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'authorizations'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
);

CREATE POLICY "authorizations_admin_update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'authorizations'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
)
WITH CHECK (
  bucket_id = 'authorizations'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
);

CREATE POLICY "authorizations_admin_delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'authorizations'
  AND public.is_tenant_admin(auth.uid(), public.storage_object_tenant_id(name))
);

-- Restrict direct calls to internal permission helpers
REVOKE EXECUTE ON FUNCTION public.is_super_admin(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_tenant_admin(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, uuid, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.can_manage_user(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.can_assign_role(uuid, uuid, public.app_role) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_tenant_admin(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_user(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_assign_role(uuid, uuid, public.app_role) TO authenticated;