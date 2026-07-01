import Link from "next/link";
import Image from "next/image";
import { hex, tint, initials } from "@/lib/ui";

export default function ContinueConhecendo({ people = [] }) {
  if (!people.length) return null;
  return (
    <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 pt-1">
      {people.map((p) => {
        const color = hex(p.primary_color);
        const hasArt = typeof p.image_url === "string" && p.image_url.startsWith("http");
        return (
          <Link key={p.id} href={`/figurinha/${p.id}`}
            className="card3d card3d-press relative flex min-w-[210px] shrink-0 items-center gap-3 overflow-hidden p-2.5">
            <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-chip">
              {hasArt
                ? <Image src={p.image_url} alt={p.name || ""} fill sizes="48px" className="object-cover" />
                : <div className="flex h-full items-center justify-center text-sm font-extrabold" style={{ backgroundColor: tint(color), color }}>{initials(p.name)}</div>}
            </div>
            <div className="min-w-0 pr-2">
              <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-lime ring-2 ring-white" />
              <p className="truncate font-extrabold text-ink">{p.name}</p>
              <p className="truncate text-sm font-medium text-muted">{p.job_title || ""}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
