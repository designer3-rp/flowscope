import { NextResponse } from "next/server";
import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs"; // web-push precisa do runtime Node

// Configura VAPID a partir das envs do servidor
function setupVapid() {
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:contato@redepos.com.br";
  if (!pub || !priv) return false;
  webpush.setVapidDetails(subject, pub, priv);
  return true;
}

export async function POST(request) {
  // 1) autenticação simples por token (o n8n manda no header)
  const token = request.headers.get("x-push-token");
  if (!process.env.PUSH_API_TOKEN || token !== process.env.PUSH_API_TOKEN) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (!setupVapid()) {
    return NextResponse.json({ error: "VAPID não configurado" }, { status: 500 });
  }

  let body;
  try { body = await request.json(); } catch { body = {}; }

  const title = body?.title || "Álbum GP";
  const message = body?.body || "Você tem figurinhas pra abrir!";
  const url = body?.url || "/inicio";

  // 2) lista de alvos:
  //    - se o n8n mandar "subscriptions" no corpo, usa elas;
  //    - senão, busca TODOS os inscritos no banco (carteiro simples).
  let subs = Array.isArray(body?.subscriptions) ? body.subscriptions : null;

  if (!subs) {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth");
    if (error) {
      return NextResponse.json({ error: "Falha ao buscar inscritos" }, { status: 500 });
    }
    subs = (data || []).map((d) => ({
      endpoint: d.endpoint,
      keys: { p256dh: d.p256dh, auth: d.auth },
    }));
  } else {
    // normaliza caso o n8n mande no formato "plano" (endpoint/p256dh/auth)
    subs = subs.map((s) =>
      s.keys ? s : { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }
    );
  }

  const payload = JSON.stringify({ title, body: message, url });
  const admin = createAdminClient();
  let sent = 0, failed = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, payload);
        sent++;
      } catch (e) {
        failed++;
        // inscrição expirada -> remove do banco
        if (e?.statusCode === 404 || e?.statusCode === 410) {
          await admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        }
      }
    })
  );

  return NextResponse.json({ ok: true, sent, failed, total: subs.length });
}
