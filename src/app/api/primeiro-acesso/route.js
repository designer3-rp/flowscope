import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request) {
  let body;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Requisição inválida." }, { status: 400 }); }

  const ident = (body?.ident ?? body?.email ?? "").trim();
  const password = body?.password || "";
  const name = (body?.name || "").trim();

  if (!ident || password.length < 8) {
    return NextResponse.json(
      { error: "Informe um e-mail/telefone válido e uma senha de pelo menos 8 caracteres." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  // Identifica: e-mail ou telefone, e qual o status
  const { data: info } = await admin.rpc("fn_identify_login", { p_input: ident });
  const kind = info?.kind;
  const status = info?.status;
  const email = info?.email;

  if (!email || kind === "unknown") {
    return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
  }
  if (status === "active") {
    return NextResponse.json({ error: "Você já tem acesso. Use o login normal." }, { status: 409 });
  }

  // Prepara a linha em app_users conforme o caso
  if (kind === "phone") {
    if (status !== "needs_password") {
      return NextResponse.json({ error: "Esse telefone não está autorizado." }, { status: 403 });
    }
    const { data: ok } = await admin.rpc("fn_prepare_phone_signup", { p_phone: ident, p_name: name });
    if (!ok) return NextResponse.json({ error: "Esse telefone não está autorizado." }, { status: 403 });
  } else {
    // e-mail
    if (status === "domain_signup") {
      if (!name) return NextResponse.json({ error: "Informe seu nome." }, { status: 400 });
      const { data: ok } = await admin.rpc("fn_prepare_domain_signup", { p_email: email, p_name: name });
      if (!ok) return NextResponse.json({ error: "Esse e-mail não está autorizado." }, { status: 403 });
    } else if (status !== "needs_password") {
      return NextResponse.json({ error: "Esse e-mail não está autorizado. Fale com o RH/admin." }, { status: 403 });
    }
  }

  // Cria o usuário no Auth. O gatilho liga ao app_users e ativa.
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    const msg = (error.message || "").toLowerCase();
    if (msg.includes("already")) {
      return NextResponse.json({ error: "Você já tem acesso. Use o login normal." }, { status: 409 });
    }
    return NextResponse.json({ error: "Não foi possível criar o acesso." }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
