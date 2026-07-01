import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { hex } from "@/lib/ui";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AlbumGeralPage() {
  const supabase = createClient();
  const { data: progress } = await supabase.rpc("fn_progress");
  const overall = progress?.overall || { collected: 0, total: 0 };
  const companies = progress?.companies || [];
  const pct = overall.total > 0 ? Math.round((overall.collected / overall.total) * 100) : 0;

  return (
    <main className="px-5 pt-8">
      <AutoRefresh />
      <h1 className="text-3xl font-extrabold text-ink">Álbum GP</h1>
      <div className="card3d mb-6 mt-3 p-4">
        <div className="flex items-baseline justify-between">
          <span className="font-extrabold text-ink">Coleção completa</span>
          <span className="text-sm font-semibold text-muted">{overall.collected} de {overall.total}</span>
        </div>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-pill bg-line">
          <div className="bar-fill h-full rounded-pill bg-brand" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 text-xs font-semibold text-muted">{pct}% completo</p>
      </div>

      <div className="space-y-3">
        {companies.map((c) => {
          const cp = c.total > 0 ? Math.round((c.collected / c.total) * 100) : 0;
          const color = hex(c.primary_color);
          const hasLogo = typeof c.logo_url === "string" && c.logo_url.startsWith("http");
          return (
            <Link key={c.company_id} href={`/album/${c.slug || ""}`} className="card3d card3d-press flex items-center gap-3 overflow-hidden p-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-chip" style={{ backgroundColor: color }}>
                {hasLogo
                  ? <Image src={c.logo_url} alt={c.name} width={40} height={40} className="max-h-9 w-auto object-contain" />
                  : <span className="text-lg font-extrabold text-white">{c.name?.[0]}</span>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-extrabold leading-tight text-ink">{c.name}</p>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-pill bg-line">
                  <div className="bar-fill h-full rounded-pill" style={{ width: `${cp}%`, backgroundColor: color }} />
                </div>
                <p className="mt-1 text-xs font-semibold text-muted">{c.collected}/{c.total} figurinhas</p>
              </div>
              <span className="text-lg font-extrabold" style={{ color }}>{cp}%</span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
