import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const getInvite = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ token: z.string().min(8).max(128) }).parse(input))
  .handler(async ({ data }) => {
    const { data: inv, error } = await supabaseAdmin
      .from("invites")
      .select("id, tenant_id, full_name, phone, email, role, expires_at, used_at")
      .eq("token", data.token)
      .maybeSingle();

    if (error || !inv) return { ok: false as const, reason: "not_found" as const };
    if (inv.used_at) return { ok: false as const, reason: "used" as const };
    if (new Date(inv.expires_at) < new Date()) return { ok: false as const, reason: "expired" as const };

    const { data: tenant } = await supabaseAdmin
      .from("tenants")
      .select("name, slug, logo_url, color_primary")
      .eq("id", inv.tenant_id)
      .maybeSingle();

    return {
      ok: true as const,
      invite: {
        full_name: inv.full_name,
        phone: inv.phone,
        email: inv.email,
        role: inv.role,
      },
      tenant: tenant ?? null,
    };
  });

export const acceptInvite = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({
      token: z.string().min(8).max(128),
      email: z.string().email().max(255),
      password: z.string().min(6).max(72),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const { data: inv, error } = await supabaseAdmin
      .from("invites")
      .select("id, tenant_id, full_name, role, expires_at, used_at")
      .eq("token", data.token)
      .maybeSingle();

    if (error || !inv) throw new Error("Convite inválido");
    if (inv.used_at) throw new Error("Este convite já foi utilizado");
    if (new Date(inv.expires_at) < new Date()) throw new Error("Convite expirado");

    // Create the auth user (email auto-confirmed via admin API)
    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: inv.full_name },
    });
    if (createErr || !created.user) {
      throw new Error(createErr?.message ?? "Não foi possível criar a conta");
    }

    const userId = created.user.id;

    // Ensure profile
    await supabaseAdmin
      .from("profiles")
      .upsert({ id: userId, full_name: inv.full_name }, { onConflict: "id" });

    // Assign role on the tenant
    const { error: roleErr } = await supabaseAdmin.from("user_roles").insert({
      user_id: userId,
      tenant_id: inv.tenant_id,
      role: inv.role,
    });
    if (roleErr) throw new Error(roleErr.message);

    // Mark invite used
    await supabaseAdmin
      .from("invites")
      .update({ used_at: new Date().toISOString(), used_by: userId })
      .eq("id", inv.id);

    return { ok: true as const, email: data.email };
  });
