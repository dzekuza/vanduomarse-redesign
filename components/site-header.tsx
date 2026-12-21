"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { NavDropdown } from "@/components/nav-dropdown";
import type { NavLink } from "@/components/nav-links";
import { cn } from "@/lib/utils";

interface SiteHeaderProps {
  nav: readonly NavLink[];
  /** Call to action beside the menu button; a renderer can react to the open menu and close it. */
  cta: ReactNode | ((menuOpen: boolean, closeMenu: () => void) => ReactNode);
  /** Content of the full-screen menu; `close` shuts it. */
  menu: (close: () => void) => ReactNode;
  /** `overlay` floats over a hero (home); `bar` also reserves its own ink strip in the page flow. */
  placement: "overlay" | "bar";
  logoHref: string;
  /** `light`: a white bar with ink text and the dark logo, instead of the ink one. */
  tone?: "ink" | "light";
}

/**
 * Ink header, fixed to the top on every page: logo, section links, CTA and the menu button.
 * Transparent over the hero, solid ink with a blur once the page scrolls.
 * The `light` bar is not sticky: it scrolls away with the page (it is fixed only while the menu is open).
 */
export function SiteHeader({ nav, cta, menu, placement, logoHref, tone = "ink" }: SiteHeaderProps) {
  const light = tone === "light";
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.classList.add("overflow-hidden");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("overflow-hidden");
    };
  }, [menuOpen]);

  const header = (
    <header
      className={cn(
        "inset-x-0 top-0 z-20 flex items-center justify-between gap-3.5 border-b border-transparent px-gutter transition-[background-color,border-color] duration-200 md:gap-8",
        light && !menuOpen ? "absolute" : "fixed",
        light ? "h-16 py-2 md:h-20" : "h-21.5 py-4 md:h-26.5 md:py-5",
        light ? "text-ink" : "text-dust",
        placement === "overlay" && "motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 motion-safe:ease-out-strong",
        scrolled && !menuOpen && !light && "border-line-on-ink bg-ink/95 backdrop-blur-md",
        // The open menu panel is coral: switch the bar from light to ink text.
        menuOpen && "text-ink",
      )}
    >
      {/* On the page the logo points to, the link does not navigate: close the open menu itself. */}
      <Link prefetch={false} href={logoHref} aria-label="Vanduo Marse, pradžia" onClick={() => setMenuOpen(false)} className={cn("shrink-0", light ? "flex min-h-11 w-22 items-center md:w-27" : "w-29 md:w-35")}>
        <Image src={light ? "/brand/logo-dark.svg" : "/brand/logo-light.svg"} alt="Vanduo Marse" width={121} height={46} loading="eager" fetchPriority="high" className="h-auto w-full" />
      </Link>
      <nav aria-label="Pagrindinis meniu" className="hidden items-center gap-8 text-xs xl:flex">
        {nav.map((l) =>
          l.children ? (
            <NavDropdown key={l.href} link={{ ...l, children: l.children }} />
          ) : (
            <Link
            prefetch={false}
              key={l.href}
              href={l.href}
              className="relative inline-flex min-h-11 items-center whitespace-nowrap after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current motion-safe:after:transition-transform motion-safe:after:duration-200 motion-safe:after:ease-out-strong hover:after:scale-x-100"
            >
              {l.label}
            </Link>
          ),
        )}
      </nav>
      <div className="flex items-center gap-2 md:gap-3">
        {typeof cta === "function" ? cta(menuOpen, () => setMenuOpen(false)) : cta}
        <button
          type="button"
          aria-label={menuOpen ? "Uždaryti meniu" : "Atidaryti meniu"}
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? "menu-panel" : undefined}
          onClick={() => setMenuOpen((o) => !o)}
          className={cn("grid size-11 place-content-center gap-1.75 border transition-[scale] duration-150 ease-out-strong motion-safe:active:scale-95 md:w-12", menuOpen ? "border-ink/30" : light ? "border-line" : "border-line-on-ink")}
        >
          <span className={cn("h-px w-5 bg-current motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out-strong", menuOpen && "translate-y-1 rotate-45")} />
          <span className={cn("h-px w-5 bg-current motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out-strong", menuOpen && "-translate-y-1 -rotate-45")} />
        </button>
      </div>
    </header>
  );

  return (
    <>
      {placement === "bar" ? <div className={cn("relative", light ? "h-16 bg-white md:h-20" : "h-21.5 bg-ink md:h-26.5")}>{header}</div> : header}
      {menuOpen ? menu(() => setMenuOpen(false)) : null}
    </>
  );
}
