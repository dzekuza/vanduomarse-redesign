import "server-only";
import sanitizeHtml, { type Tag } from "sanitize-html";
import { PAGE_PHOTO_BUCKET } from "@/lib/page-content";
import { SITE_URL } from "@/lib/site";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Article bodies come from the owner's rich text editor, but are cleaned on save and again on render:
 * only the tags the editor produces, links over http(s)/mailto/tel, images from our own photo bucket or the site's own photo folders,
 * and YouTube embeds (privacy mode). Everything else, scripts and inline styles included, is dropped.
 */

const YOUTUBE_HOSTS = ["www.youtube-nocookie.com", "www.youtube.com"];

/** Photos shipped with the site: `public/landing` and `public/quads`. */
const SITE_PHOTO = /^\/(landing|quads)\/[a-z0-9/-]+\.(webp|jpg)$/;

const ownImage = (src: string | undefined) => !!src && (SITE_PHOTO.test(src) || src.startsWith(`${supabaseEnv().url}/storage/v1/object/public/${PAGE_PHOTO_BUCKET}/`));

/** Our own pages open in the same tab. */
const ownPage = (href: string | undefined) => !!href && (/^[/#](?!\/)/.test(href) || href === SITE_URL || href.startsWith(`${SITE_URL}/`));

export function sanitizeArticleHtml(html: string): string {
  const clean = sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "em", "u", "s", "h2", "h3", "ul", "ol", "li", "blockquote", "a", "img", "hr", "div", "iframe"],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "loading"],
      div: ["data-youtube-video"],
      iframe: ["src", "width", "height", "allowfullscreen", "frameborder", "title"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedIframeHostnames: YOUTUBE_HOSTS,
    transformTags: {
      a: (tag, { href }): Tag => ({ tagName: tag, attribs: ownPage(href) ? { href } : { href, rel: "noopener noreferrer", target: "_blank" } }),
      img: (tag, { src, alt = "" }): Tag => ({ tagName: tag, attribs: { src, alt, loading: "lazy" } }),
    },
    exclusiveFilter: (frame) =>
      (frame.tag === "img" && !ownImage(frame.attribs.src)) ||
      (frame.tag === "iframe" && !frame.attribs.src) ||
      (frame.tag === "div" && !("data-youtube-video" in frame.attribs)),
  });
  // The editor leaves an empty paragraph after a trailing list, image or video.
  return clean.replace(/(<p><\/p>\s*)+$/, "");
}
