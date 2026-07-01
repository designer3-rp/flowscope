"use client";
import { useEffect, useState } from "react";
import Image from "next/image";

function isStandalone() {
  if (typeof window === "undefined") return true;
  const mql = window.matchMedia?.("(display-mode: standalone)")?.matches;
  const iosStandalone = window.navigator?.standalone === true;
  return !!(mql || iosStandalone);
}
function getPlatform() {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  return "other";
}

export default function InstallBanner() {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState("other");

  useEffect(() => {
    setPlatform(getPlatform());
    setShow(!isStandalone());
    const onChange = (e) => { if (e.matches) setShow(false); };
    const mql = window.matchMedia?.("(display-mode: standalone)");
    mql?.addEventListener?.("change", onChange);
    window.addEventListener("appinstalled", () => setShow(false));
    return () => mql?.removeEventListener?.("change", onChange);
  }, []);

  if (!show) return null;

  const steps =
    platform === "android"
      ? [
          "Toque no menu ⋮ (três pontinhos) do navegador.",
          "Toque em “Instalar app” ou “Adicionar à tela inicial”.",
          "Confirme em “Instalar”. Pronto! 🎉",
        ]
      : platform === "ios"
      ? [
          "Toque no botão Compartilhar (⬆️) na barra do Safari.",
          "Role e toque em “Adicionar à Tela de Início”.",
          "Toque em “Adicionar”. Pronto! 🎉",
        ]
      : [
          "Abra este site no navegador do seu celular.",
          "No menu, procure “Instalar app” ou “Adicionar à tela inicial”.",
          "Confirme. Pronto! 🎉",
        ];

  return (
    <>
      {/* banner fixo (sem botão de fechar) */}
      <button
        onClick={() => setOpen(true)}
        className="mb-4 flex w-full items-center gap-3 rounded-card bg-white p-3 text-left shadow-soft ring-1 ring-line"
      >
        <Image src="/icon.jpg" alt="Álbum GP" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold leading-tight text-ink">Instale o Álbum GP</p>
          <p className="truncate text-xs font-medium text-muted">Tenha a melhor experiência, em tela cheia</p>
        </div>
        <span className="btn3d shrink-0 bg-brand px-4 py-2 text-sm" style={{ "--btn-shadow": "#1E4FD0" }}>
          Instalar
        </span>
      </button>

      {/* modal de instruções (limpo) */}
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center"
          onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-card bg-white p-6 shadow-hero" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <Image src="/icon.jpg" alt="" width={44} height={44} className="h-11 w-11 rounded-xl object-cover" />
              <div>
                <h2 className="text-lg font-extrabold leading-tight text-ink">Instalar o Álbum GP</h2>
                <p className="text-xs font-medium text-muted">Fica como um app na sua tela inicial</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {steps.map((t, i) => (
                <div key={i} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand/10 text-sm font-extrabold text-brand">
                    {i + 1}
                  </span>
                  <p className="pt-0.5 text-sm leading-snug text-ink">{t}</p>
                </div>
              ))}
            </div>

            <button onClick={() => setOpen(false)}
              className="btn3d mt-6 w-full bg-brand py-3 text-base" style={{ "--btn-shadow": "#1E4FD0" }}>
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
