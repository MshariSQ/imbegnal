"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLang } from "@/lib/lang-context";
import { mountFilm } from "@/lib/film/engine";
import { setFilmCrumbs } from "./FilmPage";

/**
 * The film's world for pages that are tools or documents (Code Lab, sign-in, the dashboard, a
 * challenge's workspace ...): the same living grid behind them and the same dissolve between pages,
 * with the page itself in normal flow so it stays quick to use.
 */
export default function FilmFrame({ children }: { children: React.ReactNode }) {
  const { lang } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  useEffect(() => { setFilmCrumbs([]); }, [pathname]);
  useEffect(() => {
    if (!ref.current) return;
    const RTL = lang === "ar";
    const handle = mountFilm(ref.current, {
      scenes: [{ id: "backdrop", vh: 1, art: (a) => { a.stars(); a.rain(0.05, 0.35); } }],
      RTL, t: (ar, en) => (RTL ? ar : en), navigate: (href) => router.push(href),
    });
    return () => handle.destroy();
  }, [lang, router, pathname]);

  return (
    <>
      <div className="film-backdrop" aria-hidden="true"><div ref={ref} className="filmroot" /></div>
      <div className="film-content flex-1">{children}</div>
      <footer className="film-foot">
        <Link href="/about/">{t("من نحن", "About")}</Link>
        <Link href="/privacy/">{t("الخصوصية", "Privacy")}</Link>
        <Link href="/terms/">{t("الشروط", "Terms")}</Link>
        <a href="https://github.com/MshariSQ/imbegnal" target="_blank" rel="noopener noreferrer">GitHub</a>
      </footer>
    </>
  );
}
