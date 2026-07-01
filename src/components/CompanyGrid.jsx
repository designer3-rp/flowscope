import Link from "next/link";
import Image from "next/image";
import { hex } from "@/lib/ui";

export default function CompanyGrid({ companies = [] }) {
  if (!companies.length) return <p className="text-sm text-muted">Nenhuma empresa cadastrada ainda.</p>;
  return (
    <div className="grid grid-cols-2 gap-3">
      {companies.map((c) => {
        const pct = c.total > 0 ? Math.round((c.collected / c.total) * 100) : 0;
        const color = hex(c.primary_color);
        const hasLogo = typeof c.logo_url === "string" && c.logo_url.startsWith("http");
        return (
          <Link key={c.company_id} href={`/album/${c.slug || ""}`}
            className="card3d card3d-press overflow-hidden">
            <div className="flex h-20 items-center justify-center" style={{ backgroundColor: color }}>
              {hasLogo
                ? <Image src={c.logo_url} alt={c.name} width={56} height={56} className="max-h-12 w-auto object-contain" />
                : <span className="px-2 text-center text-lg font-extrabold leading-tight text-white">{c.name}</span>}
            </div>
            <div className="p-3">
              <p className="truncate text-sm font-extrabold leading-tight text-ink">{c.name}</p>
              <p className="mt-0.5 text-xs font-semibold text-muted">{c.collected}/{c.total}</p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-pill bg-line">
                <div className="bar-fill h-full rounded-pill" style={{ width: `${pct}%`, backgroundColor: color }} />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
