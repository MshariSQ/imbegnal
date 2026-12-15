"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthUser, signOut } from "@/lib/auth";
import { useLang } from "@/lib/lang-context";
import { isCourseMapPath } from "@/data/career-path-keys";
import Avatar from "@/components/ui/Avatar";
import { useFilmCrumbs } from "./FilmPage";

/** The site's top bar on film pages: brand, where you are, language, and your account. */
export default function FilmBar() {
  const { lang, tx, setLang } = useLang();
  const user = useAuthUser();
  const crumbs = useFilmCrumbs();
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [nav, setNav] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    if (!nav) return;
    const close = (e: MouseEvent) => { if (!navRef.current?.contains(e.target as Node)) setNav(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setNav(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [nav]);
  const sections: [string, string][] = [
    ["/courses/", tx.nav.learn], ["/code-lab/", tx.nav.codeLab], ["/challenges/", tx.nav.challenges],
    ["/roadmaps/", tx.nav.roadmaps], ["/certifications/", tx.nav.certifications], ["/resources/", tx.nav.resources],
    ["/dashboard/", tx.nav.dashboard], ["/about/", tx.nav.about],
  ];
  // Lessons, course pages and course maps (/roadmaps/<track-id>/) belong to Courses.
  const inCourses = pathname.startsWith("/courses") || pathname.startsWith("/learn") || isCourseMapPath(pathname);
  const isActive = (href: string) => (href === "/courses/" ? inCourses : !inCourses && pathname.startsWith(href.replace(/\/$/, "")));

  // the menus close when the page changes (state reset keyed on the route)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(false); setNav(false); }

  return (
    <header className="filmbar">
      <Link href="/" className="filmbar-brand">⚡ IMBEGNAL</Link>
      <nav className="filmbar-crumbs" aria-label={t("وين أنت", "You are here")}>
        {crumbs.slice(1).map(([label, href], i, a) => (
          <span key={i}>
            <i aria-hidden="true">›</i>
            {href && i < a.length - 1 ? <Link href={href}>{label}</Link> : <span className="here">{label}</span>}
          </span>
        ))}
      </nav>
      <div className="filmbar-actions">
        <div className="filmbar-menu" ref={navRef}>
          <button type="button" className="filmbar-btn" aria-expanded={nav} aria-label={tx.nav.menu} onClick={() => setNav(!nav)}>☰ <span className="filmbar-word">{tx.nav.menu}</span></button>
          <nav className="filmbar-drop" hidden={!nav} aria-label="Main">{sections.map(([href, label]) => <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}>{label}</Link>)}</nav>
        </div>
        <button type="button" className="filmbar-btn" onClick={() => setLang(lang === "ar" ? "en" : "ar")} lang={lang === "ar" ? "en" : "ar"}>
          {lang === "ar" ? "EN" : "عربي"}
        </button>
        {user ? (
          <div className="filmbar-menu" ref={menuRef}>
            <button type="button" className="filmbar-btn user" aria-expanded={open} onClick={() => setOpen(!open)}>
              <Avatar src={user.avatar} name={user.name || user.username} size={22} />
              <span>{user.name || user.username}</span>
            </button>
            {open && (
              <div className="filmbar-drop">
                <Link href="/dashboard/">{tx.nav.dashboard}</Link>
                <Link href={`/profile/?u=${user.username}`}>{tx.nav.profile}</Link>
                <button type="button" onClick={signOut}>{tx.nav.signOut}</button>
              </div>
            )}
          </div>
        ) : (
          <Link href="/login/" className="filmbar-btn primary">{tx.nav.login}</Link>
        )}
      </div>
    </header>
  );
}
