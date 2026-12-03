import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ ok: false, error: "Method not allowed." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) {
      return respond({ ok: false, error: "Server secrets are not configured." }, 500);
    }

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return respond({ ok: false, error: "Authentication required." }, 401);

    const callerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await callerClient.auth.getUser(token);
    if (authError || !authData.user) return respond({ ok: false, error: "Invalid session." }, 401);

    const service = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: owner, error: ownerError } = await service
      .from("admin_members").select("role").eq("user_id", authData.user.id).maybeSingle();
    if (ownerError || owner?.role !== "owner") {
      return respond({ ok: false, error: "Only the Owner can manage administrators." }, 403);
    }

    const body = await req.json();
    if (body.action === "list") {
      const { data: members, error: membersError } = await service
        .from("admin_members").select("user_id,role").order("role");
      if (membersError) throw membersError;

      const { data: usersData, error: usersError } = await service.auth.admin.listUsers({
        page: 1, perPage: 1000,
      });
      if (usersError) throw usersError;
      const users = new Map(usersData.users.map((user) => [user.id, user.email || ""]));
      const admins = (members || []).map((member) => ({
        user_id: member.user_id,
        role: member.role,
        email: users.get(member.user_id) || "Email unavailable",
      }));
      return respond({ ok: true, admins });
    }

    if (body.action === "invite") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return respond({ ok: false, error: "Please enter a valid email address." }, 400);
      }
      if (email === String(authData.user.email || "").toLowerCase()) {
        return respond({ ok: false, error: "This account is already the Owner." }, 400);
      }
      const { data: usersData, error: usersError } = await service.auth.admin.listUsers({
        page: 1, perPage: 1000,
      });
      if (usersError) throw usersError;
      const existing = usersData.users.find((user) => (user.email || "").toLowerCase() === email);

      // If this email already has a Supabase account, grant admin access to that
      // existing user instead of trying to send a second invitation.
      if (existing) {
        const { data: currentMember, error: memberLookupError } = await service
          .from("admin_members").select("user_id,role").eq("user_id", existing.id).maybeSingle();
        if (memberLookupError) throw memberLookupError;
        if (currentMember) {
          return respond({ ok: true, alreadyAdmin: true, invited: {
            user_id: existing.id, email, role: currentMember.role,
          } });
        }
        const { error: grantError } = await service.from("admin_members").insert({
          user_id: existing.id, role: "admin",
        });
        if (grantError) throw grantError;
        return respond({ ok: true, granted: true, invited: {
          user_id: existing.id, email, role: "admin",
        } });
      }

      // New email: create the Supabase account and send the normal invitation.
      const redirectTo = typeof body.redirectTo === "string" ? body.redirectTo : undefined;
      const { data: invited, error: inviteError } = await service.auth.admin.inviteUserByEmail(
        email, redirectTo ? { redirectTo } : undefined,
      );
      if (inviteError) throw inviteError;
      if (!invited.user) throw new Error("Invitation did not return a user.");

      const { error: insertError } = await service.from("admin_members").insert({
        user_id: invited.user.id, role: "admin",
      });
      if (insertError) {
        await service.auth.admin.deleteUser(invited.user.id);
        throw insertError;
      }
      return respond({ ok: true, invited: { user_id: invited.user.id, email, role: "admin" } });
    }

    if (body.action === "revoke") {
      const userId = String(body.userId || "");
      if (!userId || userId === authData.user.id) {
        return respond({ ok: false, error: "You cannot revoke your own Owner access." }, 400);
      }
      const { data: target, error: targetError } = await service
        .from("admin_members").select("role").eq("user_id", userId).maybeSingle();
      if (targetError) throw targetError;
      if (!target) return respond({ ok: false, error: "Administrator not found." }, 404);
      if (target.role === "owner") {
        return respond({ ok: false, error: "Owner access cannot be revoked here." }, 403);
      }
      const { error: deleteError } = await service.from("admin_members").delete().eq("user_id", userId);
      if (deleteError) throw deleteError;
      return respond({ ok: true });
    }

    return respond({ ok: false, error: "Unknown action." }, 400);
  } catch (error) {
    console.error("admin-management error:", error);
    return respond({ ok: false, error: error instanceof Error ? error.message : "Unexpected server error." }, 500);
  }
});
