import Image from "next/image";

export default function AuthShell({ children }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center bg-bg px-6 py-10">
      <div className="mb-8 text-center">
        <div className="splash-pop mx-auto mb-3 h-24 w-24 overflow-hidden rounded-3xl shadow-hero">
          <Image src="/icon.jpg" alt="Álbum GP" width={96} height={96} priority className="h-full w-full object-cover" />
        </div>
        <h1 className="text-4xl font-extrabold leading-none text-ink">Álbum GP</h1>
        <p className="mt-1 text-sm font-medium text-muted">Conheça quem faz o grupo acontecer</p>
      </div>
      {children}
    </div>
  );
}
