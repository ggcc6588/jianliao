import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });

  try {
    const { mode, nickname, password } = await req.json();
    const cleanNickname = String(nickname ?? "").trim();
    if (!cleanNickname || cleanNickname.length > 30 || String(password ?? "").length < 6) {
      return Response.json({ error: "昵称为 1 到 30 个字符，密码至少 6 位。" }, { status: 400, headers: corsHeaders });
    }
    if (mode !== "signup" && mode !== "login") {
      return Response.json({ error: "无效的操作。" }, { status: 400, headers: corsHeaders });
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    if (!url || !serviceKey || !anonKey) throw new Error("后台尚未配置密钥。");

    const code = Array.from(cleanNickname.toLowerCase())
      .map((ch) => ch.codePointAt(0)!.toString(16)).join("");
    const email = `u${code}@login.jianliao.com`;

    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const publicClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });

    if (mode === "signup") {
      const { error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { nickname: cleanNickname },
      });
      if (createError) throw createError;
    }

    const { data, error } = await publicClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return Response.json({ session: data.session }, { headers: corsHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "操作失败，请稍后重试。";
    return Response.json({ error: message }, { status: 400, headers: corsHeaders });
  }
});
