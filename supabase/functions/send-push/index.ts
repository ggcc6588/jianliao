import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });

  const webhookSecret = Deno.env.get("PUSH_WEBHOOK_SECRET");
  if (!webhookSecret || req.headers.get("x-webhook-secret") !== webhookSecret) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const message = body.record ?? body;
    const messageId = message.id;
    const conversationId = message.conversation_id;
    const senderId = message.sender_id;
    if (!messageId || !conversationId || !senderId) {
      return Response.json({ error: "Missing message fields" }, { status: 400, headers: corsHeaders });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const publicKey = Deno.env.get("VAPID_PUBLIC_KEY")!;
    const privateKey = Deno.env.get("VAPID_PRIVATE_KEY")!;
    const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@jianliao.app";
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    const [{ data: members, error: memberError }, { data: sender }] = await Promise.all([
      admin.from("conversation_members").select("user_id").eq("conversation_id", conversationId).neq("user_id", senderId),
      admin.from("profiles").select("display_name").eq("id", senderId).maybeSingle()
    ]);
    if (memberError) throw memberError;
    const recipientIds = (members ?? []).map((row: { user_id: string }) => row.user_id);
    if (!recipientIds.length) return Response.json({ sent: 0 }, { headers: corsHeaders });

    const { data: subscriptions, error: subscriptionError } = await admin
      .from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth").in("user_id", recipientIds);
    if (subscriptionError) throw subscriptionError;
    if (!subscriptions?.length) return Response.json({ sent: 0 }, { headers: corsHeaders });

    webpush.setVapidDetails(subject, publicKey, privateKey);
    const title = sender?.display_name || "新消息";
    const rawText = String(message.content ?? message.text ?? "");
    const bodyText = message.message_type === "image" ? "发来一张图片"
      : message.message_type === "voice" ? "发来一条语音"
      : message.message_type === "file" ? "发来了一个文件"
      : rawText.slice(0, 100) || "你收到了一条新消息";
    const payload = JSON.stringify({ title, body: bodyText, url: "/jianliao/" });

    let sent = 0;
    const expired: string[] = [];
    await Promise.all(subscriptions.map(async (row: any) => {
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          payload
        );
        sent++;
      } catch (error) {
        if (error?.statusCode === 404 || error?.statusCode === 410) expired.push(row.id);
      }
    }));
    if (expired.length) await admin.from("push_subscriptions").delete().in("id", expired);
    return Response.json({ sent, expired: expired.length }, { headers: corsHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Push delivery failed";
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
});
