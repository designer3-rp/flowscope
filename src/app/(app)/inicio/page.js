import Link from "next/link";
import InstallBanner from "@/components/InstallBanner";
import AutoRefresh from "@/components/AutoRefresh";
import { createClient } from "@/lib/supabase/server";
import PackHero from "@/components/PackHero";
import CompanyGrid from "@/components/CompanyGrid";
import ContinueConhecendo from "@/components/ContinueConhecendo";
import PushInvite from "@/components/PushInvite";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function dateLabel() {
  const s = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date());
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default async function InicioPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: appUser } = await supabase.from("app_users").select("name").eq("auth_user_id", user.id).maybeSingle();
  const { data: progress } = await supabase.rpc("fn_progress");
  const { data: pack, error: packError } = await supabase.rpc("fn_get_today_pack");
  if (packError) console.error("fn_get_today_pack ERRO:", packError.message, packError.code, packError.details);

  const { data: owned } = await supabase
    .from("user_stickers")
    .select("sticker_id, stickers(id, name, job_title, image_url, companies(primary_color))");
  const { data: views } = await supabase.from("sticker_views").select("sticker_id");
  const viewed = new Set((views || []).map((v) => v.sticker_id));
  const toRead = (owned || []).filter((o) => o.stickers && !viewed.has(o.sticker_id)).map((o) => ({
    id: o.stickers.id, name: o.stickers.name, job_title: o.stickers.job_title,
    image_url: o.stickers.image_url, primary_color: o.stickers.companies?.primary_color,
  })).slice(0, 8);

  const firstName = (appUser?.name || "").split(" ")[0] || "colega";
  const overall = progress?.overall || { collected: 0, total: 0 };
  const companies = progress?.companies || [];
  const packCount = (pack?.items || []).length;
  const pct = overall.total > 0 ? Math.round((overall.collected / overall.total) * 100) : 0;

  return (
    <main className="px-5 pt-8">
      <AutoRefresh />
      <InstallBanner />
      <header className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold leading-tight text-ink">Olá, {firstName} 👋</h1>
          <p className="text-sm font-medium text-muted">{dateLabel()}</p>
        </div>
        <Link href="/perfil" className="press grid h-12 w-12 place-items-center rounded-full text-lg font-extrabold text-white shadow-soft" style={{ background: "linear-gradient(180deg,#FFC83D,#D99A00)" }}>
          {firstName.charAt(0).toUpperCase()}
        </Link>
      </header>

      <section className="mb-6 bounce-in"><PackHero state={pack?.state || "available"} count={packCount} /></section>

      <PushInvite hasCollected={overall.collected > 0} />

      <section className="card3d mb-6 p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-extrabold text-ink">Seu progresso</h2>
          <span className="text-sm font-semibold text-muted">{overall.collected} de {overall.total}</span>
        </div>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-pill bg-line">
          <div className="bar-fill h-full rounded-pill bg-brand" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 text-xs font-semibold text-muted">{pct}% do álbum completo</p>
      </section>

      <section className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-ink">Empresas</h2>
          <Link href="/album" className="press text-sm font-extrabold text-brand">Ver álbum →</Link>
        </div>
        <CompanyGrid companies={companies} />
      </section>

      {toRead.length > 0 && (
        <section className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-ink">Continue conhecendo</h2>
            <span className="text-sm font-semibold text-muted">{toRead.length} para ler</span>
          </div>
          <ContinueConhecendo people={toRead} />
        </section>
      )}
    </main>
  );
}
