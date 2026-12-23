import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ConsentManager } from "@/components/consent/consent-manager";
import { ReactGrab } from "@/components/dev/react-grab";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

// Termina, the live vanduomarse.lt face (licensed): Bold for headings, Regular for
// body text, Medium/SemiBold for UI emphasis (admin card titles, row labels) that
// needs more weight than Regular without the full heft of Bold.
const termina = localFont({
  variable: "--font-termina",
  src: [
    { path: "./fonts/Termina-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Termina-Bold.woff2", weight: "700", style: "normal" },
  ],
  declarations: [{ prop: "font-family", value: "termina" }],
});

// Same family (the name must stay "termina", which `--font-termina` points to), not preloaded: public pages hardly use these weights, and preloading them slowed the main photo.
const terminaUi = localFont({
  variable: "--font-termina-ui",
  src: [
    { path: "./fonts/Termina-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Termina-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  declarations: [{ prop: "font-family", value: "termina" }],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Vanduo Marse - kabelinis vandenlenčių parkas", template: "%s | Vanduo Marse" },
  description:
    "Vanduo Marse: kabelinis vandenlenčių parkas Kauno rajone. Plaukimas, Marso akademija, Pirtis Marse, Miegas Marse ir Skoniai Marse.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="lt" data-scroll-behavior="smooth" className={cn("h-full antialiased font-sans", termina.variable, terminaUi.variable)}>
      <body className="theme-marse min-h-full flex flex-col bg-dust text-ink">
        {process.env.NODE_ENV === "development" ? <ReactGrab /> : null}
        {children}
        <ConsentManager />
      </body>
    </html>
  );
}
