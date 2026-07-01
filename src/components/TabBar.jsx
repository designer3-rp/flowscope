"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/inicio", label: "Início", icon: "M3 11l9-8 9 8M5 10v10h14V10" },
  { href: "/album", label: "Álbum", icon: "M4 5h16v14H4zM9 5v14M4 12h5" },
  { href: "/perfil", label: "Perfil", icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 20a8 8 0 0116 0" },
];

export default function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t-2 border-line bg-white px-2 py-2 pb-3">
      <div className="flex items-stretch justify-around">
        {tabs.map((t) => {
          const active = pathname.startsWith(t.href);
          return (
            <Link key={t.href} href={t.href} className="press flex flex-1 flex-col items-center gap-1 py-1">
              <span className={`grid h-10 w-12 place-items-center rounded-chip ${active ? "bg-brand/10" : ""}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke={active ? "#2F6BFF" : "#A6ABB9"}
                  strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                  <path d={t.icon} />
                </svg>
              </span>
              <span className={`text-xs ${active ? "font-extrabold text-brand" : "font-semibold text-muted"}`}>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
