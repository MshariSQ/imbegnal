"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import FilmBar from "./FilmBar";
import FilmFrame from "./FilmFrame";

/** Pages that are films from start to end; every other page sits inside FilmFrame. */
const FILM_ROUTES = [/^\/$/, /^\/courses\/?$/, /^\/learn(\/.*)?$/, /^\/roadmaps\/?$/, /^\/challenges\/?$/];

export const isFilmRoute = (pathname: string) => FILM_ROUTES.some((re) => re.test(pathname));

/** The film bar over every page. The film is a dark screen, so the whole site uses the dark theme. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  useEffect(() => { document.documentElement.setAttribute("data-theme", "dark"); }, [pathname]);
  return (
    <>
      <FilmBar />
      {isFilmRoute(pathname) ? <div className="flex-1">{children}</div> : <FilmFrame>{children}</FilmFrame>}
    </>
  );
}
