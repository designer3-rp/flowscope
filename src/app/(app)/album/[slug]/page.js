import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { padNum, hex } from "@/lib/ui";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function Thumb({ s, color, has, unread, href }) {
  const hasArt = typeof s.image_url === "string" && s.image_url.startsWith("http");
  if (!has) {
    return (
      <div className="flex items-center justify-center rounded-chip bg-black/[0.05]" style={{ aspectRatio: "3/4" }}>
        <span className="text-base font-bold text-muted/50">{padNum(s.sticker_number)}</span>
      </div>
    );
  }
  return (
    <Link href={href} className="press relative block overflow-hidden rounded-chip shadow-soft" style={{ aspectRatio: "3/4" }}>
      {unread && <span className="absolute right-1.5 top-1.5 z-10 h-3 w-3 rounded-full bg-lime ring-2 ring-white" />}
      <span className="absolute left-1 top-1 z-10 rounded-md bg-black/45 px-1.5 py-0.5 text-[10px] font-extrabold text-white">#{padNum(s.sticker_number)}</span>
      {hasArt
        ? <Image src={s.image_url} alt={s.name || ""} fill sizes="25vw" className="object-cover" />
        : <div className="flex h-full items-center justify-center bg-white text-xs font-extrabold" style={{ color }}>{padNum(s.sticker_number)}</div>}
    </Link>
  );
}

export default async function CompanyAlbumPage({ params }) {
  const supabase = createClient();
  const { data: company } = await supabase.from("companies").select("*").eq("slug", params.slug).maybeSingle();
  if (!company) return <main className="px-5 pt-10"><p className="text-muted">Empresa não encontrada.</p></main>;

  const color = hex(company.primary_color);
  const hasLogo = typeof company.logo_url === "string" && company.logo_url.startsWith("http");
  const { data: stickers = [] } = await supabase.from("stickers").select("*").eq("company_id", company.id).eq("is_active", true).order("sticker_number", { ascending: true });
  const { data: owned = [] } = await supabase.from("user_stickers").select("sticker_id");
  const { data: views = [] } = await supabase.from("sticker_views").select("sticker_id");

  const ownedSet = new Set((owned || []).map((o) => o.sticker_id));
  const viewedSet = new Set((views || []).map((v) => v.sticker_id));
  const list = stickers || [];
  const legends = list.filter((s) => s.is_legend);
  const todos = list.filter((s) => !s.is_legend);
  const collected = list.filter((s) => ownedSet.has(s.id)).length;
  const total = list.length;
  const pct = total > 0 ? Math.round((collected / total) * 100) : 0;

  return (
    <main className="pb-10">
      <AutoRefresh />
      <header className="relative overflow-hidden rounded-b-card px-5 pb-6 pt-10 text-white" style={{ backgroundColor: color }}>
        <div className="pointer-events-none absolute -right-8 -top-10 h-44 w-44 rounded-full bg-white/15 blur-2xl" />
        <Link href="/album" className="press relative grid h-10 w-10 place-items-center rounded-full bg-white/20 text-white">←</Link>
        <div className="relative mt-4 flex items-center gap-3">
          {hasLogo && <Image src={company.logo_url} alt={company.name} width={48} height={48} className="max-h-11 w-auto object-contain" />}
          <div>
            <p className="text-xs font-bold tracking-[0.3em] text-white/80">ÁLBUM</p>
            <h1 className="text-3xl font-extrabold leading-tight">{company.name}</h1>
          </div>
        </div>
        <p className="relative mt-2 text-sm font-semibold text-white/90">{collected} de {total} figurinhas · {pct}%</p>
        <div className="relative mt-2 h-3 w-full overflow-hidden rounded-pill bg-white/25">
          <div className="bar-fill h-full rounded-pill bg-white" style={{ width: `${pct}%` }} />
        </div>
      </header>

      {legends.length > 0 && (
        <section className="px-5 pt-6">
          <p className="mb-3 text-sm font-extrabold tracking-wide text-gold-deep">★ LEGENDS</p>
          <div className="grid grid-cols-3 gap-3">
            {legends.map((s) => {
              const has = ownedSet.has(s.id);
              const hasArt = typeof s.image_url === "string" && s.image_url.startsWith("http");
              return has ? (
                <Link key={s.id} href={`/figurinha/${s.id}`} className="press">
                  <div className="relative overflow-hidden rounded-chip legend-frame" style={{ aspectRatio: "3/4" }}>
                    {hasArt ? <Image src={s.image_url} alt={s.name} fill sizes="110px" className="object-cover" />
                      : <div className="flex h-full items-center justify-center bg-white text-lg font-bold" style={{ color }}>{padNum(s.sticker_number)}</div>}
                  </div>
                  <p className="mt-1.5 text-center text-xs font-extrabold text-gold-deep">★ LEGEND</p>
                </Link>
              ) : (
                <div key={s.id}>
                  <div className="flex items-center justify-center rounded-chip bg-white legend-frame" style={{ aspectRatio: "3/4" }}>
                    <span className="text-base font-bold text-muted/50">{padNum(s.sticker_number)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="px-5 pt-6">
        <p className="mb-3 text-sm font-extrabold text-ink">Todos</p>
        <div className="grid grid-cols-4 gap-2">
          {todos.map((s) => (
            <Thumb key={s.id} s={s} color={color} has={ownedSet.has(s.id)}
              unread={ownedSet.has(s.id) && !viewedSet.has(s.id)} href={`/figurinha/${s.id}`} />
          ))}
        </div>
      </section>
    </main>
  );
}
