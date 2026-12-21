import "server-only";
import sanitizeHtml from "sanitize-html";
import { PAGE_PHOTO_BUCKET } from "@/lib/page-content";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Article bodies come from the owner's rich text editor, but are cleaned on save and again on render:
 * only the tags the editor produces, links over http(s)/mailto/tel, images from our own photo bucket,
 * and YouTube embeds (privacy mode). Everything else, scripts and inline styles included, is dropped.
 */

const YOUTUBE_HOSTS = ["www.youtube-nocookie.com", "www.youtube.com"];

const ownImage = (src: string | undefined) => !!src && src.startsWith(`${supabaseEnv().url}/storage/v1/object/public/${PAGE_PHOTO_BUCKET}/`);

export function sanitizeArticleHtml(html: string): string {
  const clean = sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "em", "u", "s", "h2", "h3", "ul", "ol", "li", "blockquote", "a", "img", "hr", "div", "iframe"],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt"],
      div: ["data-youtube-video"],
      iframe: ["src", "width", "height", "allowfullscreen", "frameborder", "title"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedIframeHostnames: YOUTUBE_HOSTS,
    transformTags: {
      a: (tag, attribs) => ({ tagName: tag, attribs: { ...attribs, rel: "noopener noreferrer", target: "_blank" } }),
    },
    exclusiveFilter: (frame) =>
      (frame.tag === "img" && !ownImage(frame.attribs.src)) ||
      (frame.tag === "iframe" && !frame.attribs.src) ||
      (frame.tag === "div" && !("data-youtube-video" in frame.attribs)),
  });
  // The editor leaves an empty paragraph after a trailing list, image or video.
  return clean.replace(/(<p><\/p>\s*)+$/, "");
}
