import Link from "next/link";
import type { ReactElement } from "react";
import { cn } from "@/lib/utils";

interface BookingHeaderProps {
  /** Last breadcrumb item (after "Marsas /"). */
  crumb: string;
  /** Small uppercase line with the water dot, on the left; the row is left out without it. */
  kicker?: string;
  /** Small uppercase line on the right (hidden on phones). */
  tagline?: string;
  /** A plain second line is coral; an element can set its own emphasis. */
  title: [string] | [string, string | ReactElement];
  /** One paragraph, or several as an array. */
  intro?: string | string[];
  /** Extra classes for the intro paragraphs, e.g. a max width narrower than a wide title above them. */
  introClassName?: string;
  /** Render the title as a styled `div` instead of the page `h1`: for a loading placeholder streamed next to the real header. */
  placeholder?: boolean;
}

export function BookingBreadcrumb({ crumb, parent }: { crumb: string; /** Page between the home page and this one. */ parent?: { label: string; href: string } }) {
  return (
    <nav aria-label="Naršymo kelias" className="flex flex-wrap items-center gap-3 text-micro text-copy">
      <Link href="/" className="hover:text-rust">Marsas</Link>
      <span aria-hidden>/</span>
      {parent ? (
        <>
          <Link href={parent.href} className="-my-3 inline-flex min-h-11 items-center hover:text-rust">{parent.label}</Link>
          <span aria-hidden>/</span>
        </>
      ) : null}
      <span aria-current="page">{crumb}</span>
    </nav>
  );
}

export function BookingTitle({ title: [first, second], className, placeholder }: Pick<BookingHeaderProps, "title" | "placeholder"> & { className?: string }) {
  const Tag = placeholder ? "div" : "h1";
  return (
    <Tag className={cn("text-total font-bold tracking-tighter uppercase sm:text-title", className)}>
      {first}
      {second ? <><br />{typeof second === "string" ? <span className="text-rust">{second}</span> : second}</> : null}
    </Tag>
  );
}

/** Light page header for public booking pages: breadcrumb, kicker, title and intro. */
export function BookingHeader({ crumb, kicker, tagline, title, intro, introClassName, placeholder }: BookingHeaderProps) {
  return (
    <header className="space-y-6">
      <BookingBreadcrumb crumb={crumb} />
      {kicker ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-micro uppercase">
          <p className="flex items-center gap-2.5">
            <span aria-hidden className="size-1.5 rounded-full bg-water ring-4 ring-water/15" />
            {kicker}
          </p>
          {tagline ? <p className="max-sm:hidden">{tagline}</p> : null}
        </div>
      ) : null}
      <BookingTitle title={title} placeholder={placeholder} />
      {[intro ?? []].flat().map((paragraph) => (
        <p key={paragraph} className={cn("text-xs leading-loose text-copy md:text-sm", introClassName)}>
          {paragraph}
        </p>
      ))}
    </header>
  );
}
