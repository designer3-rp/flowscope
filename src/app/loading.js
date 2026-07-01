import Image from "next/image";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-bg">
      <div className="flex flex-col items-center">
        <div className="splash-pop overflow-hidden rounded-3xl shadow-hero">
          <Image src="/icon.jpg" alt="Álbum GP" width={104} height={104} priority />
        </div>
        <p className="mt-5 text-xl font-extrabold text-ink">Álbum GP</p>
        <div className="mt-4 flex gap-1.5">
          <span className="splash-dot h-2.5 w-2.5 rounded-full bg-brand"></span>
          <span className="splash-dot h-2.5 w-2.5 rounded-full bg-brand" style={{ animationDelay: ".15s" }}></span>
          <span className="splash-dot h-2.5 w-2.5 rounded-full bg-brand" style={{ animationDelay: ".3s" }}></span>
        </div>
      </div>
    </div>
  );
}
