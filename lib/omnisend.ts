import "server-only";

/** Omnisend REST API (server only). The key needs Contacts write (newsletter signups) and Events write (orders). */
export const OMNISEND_API = "https://api.omnisend.com/api";
const API_VERSION = "2026-03-15";

export const omnisendConfigured = () => Boolean(process.env.OMNISEND_API_KEY);

export const omnisendHeaders = () => ({
  "X-API-KEY": process.env.OMNISEND_API_KEY ?? "",
  "Omnisend-Version": API_VERSION,
  accept: "application/json",
  "content-type": "application/json",
});
