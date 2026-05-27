DO $$
DECLARE
  new_user_id uuid := gen_random_uuid();
  tupja_id uuid;
BEGIN
  -- Create auth user
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change,
    email_change_token_new, recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    new_user_id,
    'authenticated',
    'authenticated',
    'jefferson.ed.2013@gmail.com',
    crypt('Malaco123@@', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', 'Jefferson Santos'),
    now(), now(), '', '', '', ''
  );

  -- Insert identity record
  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    new_user_id,
    jsonb_build_object('sub', new_user_id::text, 'email', 'jefferson.ed.2013@gmail.com', 'email_verified', true),
    'email',
    new_user_id::text,
    now(), now(), now()
  );

  -- Ensure profile exists
  INSERT INTO public.profiles (id, full_name)
  VALUES (new_user_id, 'Jefferson Santos')
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

  -- Grant super_admin (tenant_id NULL = global)
  INSERT INTO public.user_roles (user_id, role, tenant_id)
  VALUES (new_user_id, 'super_admin', NULL);

  -- Also grant admin on TUPJA if it exists
  SELECT id INTO tupja_id FROM public.tenants WHERE slug = 'tupja' LIMIT 1;
  IF tupja_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role, tenant_id)
    VALUES (new_user_id, 'admin', tupja_id);
  END IF;
END $$;