import type { NextConfig } from "next";

/** Basic hardening for every page except the booking widgets, which proxy.ts frames for allowed origins only. */
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // /registracija takes a photo with the camera; nothing else needs a sensor.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];

/** Read at runtime by lib/email/coupon-pdf.ts. */
const COUPON_PDF_FILES = ["./app/fonts/Termina-Regular.otf", "./app/fonts/Termina-Bold.otf", "./public/brand/voucher/logo.png", "./public/brand/voucher/star.png", "./public/brand/voucher/banner.jpg"];

const nextConfig: NextConfig = {
  cacheComponents: false,
  // LAN/Tailscale hosts used to open the dev server from other devices, plus
  // 127.0.0.1 for browser automation tools that can't resolve "localhost".
  allowedDevOrigins: ["100.66.120.126", "127.210.108.239", "127.0.0.1"],
  // pdfkit reads its own data files at runtime, so it stays outside the bundle; the coupon PDF's fonts and logo are
  // read from disk, so the routes that send coupon emails must ship them.
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/stripe/webhook": COUPON_PDF_FILES,
    "/api/admin/mobile-action": COUPON_PDF_FILES,
    "/admin/**": COUPON_PDF_FILES,
    "/kuponai/**": COUPON_PDF_FILES,
    "/paskyra": COUPON_PDF_FILES,
  },
  // Sauna photos are compressed in the browser first; this is headroom for large originals.
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    // ~100 files import icons from the package root; this keeps only the icons actually used.
    optimizePackageImports: ["@phosphor-icons/react"],
    // Next.js agent upgrades track security releases only.
    agentUpgrade: "security",
  },
  images: {
    // AVIF is about a third smaller than WebP for our photos; browsers without it get WebP.
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    // Optimised copies stay in the CDN for a month instead of the 60 s default.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "images.unsplash.com" },
      // Sauna photos uploaded in /admin/pirtis (public `sauna-photos` bucket).
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/sauna-photos/**" },
      // Staff profile photos (pirtininkai) uploaded in /admin/darbuotojai (public `staff-photos` bucket).
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/staff-photos/**" },
      // Service page photos uploaded in /admin/puslapiai (public `page-photos` bucket).
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/page-photos/**" },
      // Community wall photos posted by members at /bendruomenes-ispudziai (public `community-photos` bucket).
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/community-photos/**" },
    ],
  },
  async redirects() {
    return [
      // The Black Friday page is gone (the offer ended): old ad and shared links land on the season pass.
      { source: "/registracija/wake/black-friday", destination: "/registracija?abonementas=52e95927-7591-4feb-99b4-1b92c878ca6c", permanent: true },
      // Old WordPress URLs that Google still crawls (404 / 5xx in Search Console): send them to the closest live page.
      { source: "/nameliu-rezervacija", destination: "/nakvyne", permanent: true },
      { source: "/vaiku-stovykla-sportuok-marse", destination: "/renginiai", permanent: true },
      { source: "/varzybu-taisykles", destination: "/", permanent: true },
      { source: "/atsiliepimai", destination: "/", permanent: true },
      { source: "/bendrosios-kambariu-ir-apgyvendinimo-taisykles", destination: "/nakvyne", permanent: true },
      { source: "/home", destination: "/", permanent: true },
      { source: "/rezervacijos", destination: "/rezervacija", permanent: true },
      // The old English site is gone: its pages land on the nearest Lithuanian page, any other /en path on the home page.
      { source: "/en/room-reservation", destination: "/nakvyne", permanent: true },
      { source: "/en/room-and-accommodation-rules-and-regulations", destination: "/nakvyne", permanent: true },
      { source: "/en/childrens-camp-play-sports-on-mars", destination: "/renginiai", permanent: true },
      { source: "/en/feedback", destination: "/kontaktai", permanent: true },
      { source: "/en/:path*", destination: "/", permanent: true },
      { source: "/en", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/((?!embed).*)", headers: SECURITY_HEADERS },
      // Photos under /public are renamed when they change, so browsers and the CDN may keep them for a week.
      {
        source: "/:dir(landing|brand|quads|og)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
      // The staff panel is never cached by the browser or a proxy and never indexed.
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
