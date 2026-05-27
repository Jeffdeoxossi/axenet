import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const RoleEnum = z.enum(["super_admin", "admin", "member"]);

export const createUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      email: z.string().email().max(255),
      password: z.string().min(6).max(72),
      full_name: z.string().min(1).max(255),
      role: RoleEnum,
      tenant_id: z.string().uuid().nullable(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const callerId = context.userId;

    // Permission check
    const { data: isSuper } = await supabaseAdmin.rpc("is_super_admin", { _user_id: callerId });
    let allowed = !!isSuper;
    if (!allowed) {
      if (data.role === "super_admin") {
        throw new Error("Apenas Super Admin pode criar Super Admin");
      }
      if (!data.tenant_id) {
        throw new Error("Informe o terreiro");
      }
      const { data: isTenantAdmin } = await supabaseAdmin.rpc("is_tenant_admin", {
        _user_id: callerId,
        _tenant_id: data.tenant_id,
      });
      allowed = !!isTenantAdmin;
    }
    if (!allowed) throw new Error("Sem permissão para cadastrar usuários");

    if (data.role === "super_admin" && data.tenant_id) {
      throw new Error("Super Admin não vincula a terreiro");
    }
    if (data.role !== "super_admin" && !data.tenant_id) {
      throw new Error("Informe o terreiro");
    }

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name },
    });
    if (createErr || !created.user) {
      throw new Error(createErr?.message ?? "Não foi possível criar a conta");
    }
    const userId = created.user.id;

    await supabaseAdmin
      .from("profiles")
      .upsert({ id: userId, full_name: data.full_name }, { onConflict: "id" });

    const { error: roleErr } = await supabaseAdmin.from("user_roles").insert({
      user_id: userId,
      tenant_id: data.role === "super_admin" ? null : data.tenant_id,
      role: data.role,
    });
    if (roleErr) {
      // rollback created auth user to avoid orphan
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw new Error(roleErr.message);
    }

    return { ok: true as const, user_id: userId };
  });
