"use client";

import { ArrowUpRightIcon, UserIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { CTA_ARROW_CLASS, ctaClass } from "@/components/cta";
import { scrollToBooking } from "@/components/services/schedule-request";
import { Button } from "@/components/ui/button";
import { MenuPanel } from "@/components/menu-panel";
import { ACCOUNT_LINK, SECTION_LINKS, type NavLink } from "@/components/nav-links";
import { SiteHeader } from "@/components/site-header";
import { cn } from "@/lib/utils";

/** Client half of `MainHeader`: gets the nav already stripped of hidden service pages. */
export function MainHeaderClient({ placement, nav, tone = "ink" }: { placement: "overlay" | "bar"; nav: readonly NavLink[]; tone?: "ink" | "light" }) {
  return (
    <SiteHeader
      placement={placement}
      tone={tone}
      logoHref="/"
      nav={nav}
      cta={(menuOpen, closeMenu) => (
        <>
          <Link
            href={ACCOUNT_LINK.href}
            aria-label={ACCOUNT_LINK.label}
            title={ACCOUNT_LINK.label}
            className={cn("hidden size-11 place-content-center border md:grid transition-[color,scale] duration-150 ease-out-strong motion-safe:active:scale-95", menuOpen ? "border-ink/30" : cn(tone === "light" ? "border-line" : "border-line-on-ink", "hover:text-rust"))}
          >
            <UserIcon aria-hidden size={20} />
          </Link>
          {/* Always the general booking page (owner). Only on /rezervacija itself it brings the booking card into view instead
              of reloading the page, which would also drop the choice already made. */}
          <Button asChild className={ctaClass({ tone: menuOpen ? "cream" : "coral", small: true, className: cn("gap-3 px-3 text-xs md:px-5", menuOpen && "bg-foam hover:bg-dust") })}>
            <Link
              prefetch={false}
              href="/rezervacija"
              onClick={(event) => {
                if (window.location.pathname !== "/rezervacija") return;
                event.preventDefault();
                closeMenu();
                scrollToBooking();
              }}
            >
              Rezervacija
              <ArrowUpRightIcon aria-hidden className={CTA_ARROW_CLASS} />
            </Link>
          </Button>
        </>
      )}
      menu={(close) => <MenuPanel items={[...nav, ACCOUNT_LINK]} secondary={SECTION_LINKS} secondaryTitle="Pagrindinis puslapis" onNavigate={close} />}
    />
  );
}
