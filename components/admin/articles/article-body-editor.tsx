"use client";

import {
  ArrowArcLeftIcon,
  ArrowArcRightIcon,
  ImageIcon,
  LinkIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  MinusIcon,
  QuotesIcon,
  TextBIcon,
  TextHThreeIcon,
  TextHTwoIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
  YoutubeLogoIcon,
} from "@phosphor-icons/react";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { uploadArticleImage } from "@/app/admin/article-actions";
import { resizeImage } from "@/lib/image-resize";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BodyEditorProps {
  value: string;
  onChange: (html: string) => void;
  id?: string;
}

interface ToolProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function Tool({ label, active, disabled, onClick, children }: ToolProps) {
  return (
    <Button type="button" variant={active ? "default" : "ghost"} size="icon" className="min-h-11 min-w-11" aria-label={label} title={label} aria-pressed={active} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  );
}

/** Formatting bar for the article editor: text styles, lists, link, image upload and YouTube embed. */
function Toolbar({ editor }: { editor: Editor }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  function setLink() {
    const url = window.prompt("Nuoroda (https://…). Palikite tuščią, kad pašalintumėte.", editor.getAttributes("link").href ?? "https://");
    if (url === null) return;
    if (url.trim() === "") return void editor.chain().focus().extendMarkRange("link").unsetLink().run();
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  function addVideo() {
    const url = window.prompt("YouTube vaizdo įrašo nuoroda");
    if (!url?.trim()) return;
    if (!editor.commands.setYoutubeVideo({ src: url.trim() })) toast.error("Netinkama YouTube nuoroda.");
  }

  async function addImage(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", await resizeImage(file));
    const result = await uploadArticleImage(form);
    setUploading(false);
    if (input.current) input.current.value = "";
    if ("error" in result) return void toast.error(result.error.message);
    const alt = window.prompt("Nuotraukos aprašymas (alt, neprivaloma)") ?? "";
    editor.chain().focus().setImage({ src: result.data.src, alt }).run();
  }

  return (
    <div role="toolbar" aria-label="Teksto formatavimas" className="flex flex-wrap items-center gap-0.5 border-b p-1">
      <Tool label="Paryškinti" active={state.bold} onClick={() => editor.chain().focus().toggleBold().run()}><TextBIcon size={18} /></Tool>
      <Tool label="Pasvirasis" active={state.italic} onClick={() => editor.chain().focus().toggleItalic().run()}><TextItalicIcon size={18} /></Tool>
      <Tool label="Pabrauktas" active={state.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}><TextUnderlineIcon size={18} /></Tool>
      <Tool label="Perbrauktas" active={state.strike} onClick={() => editor.chain().focus().toggleStrike().run()}><TextStrikethroughIcon size={18} /></Tool>
      <Tool label="Antraštė" active={state.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><TextHTwoIcon size={18} /></Tool>
      <Tool label="Paantraštė" active={state.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><TextHThreeIcon size={18} /></Tool>
      <Tool label="Sąrašas su taškais" active={state.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}><ListBulletsIcon size={18} /></Tool>
      <Tool label="Numeruotas sąrašas" active={state.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListNumbersIcon size={18} /></Tool>
      <Tool label="Citata" active={state.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}><QuotesIcon size={18} /></Tool>
      <Tool label="Nuoroda" active={state.link} onClick={setLink}><LinkIcon size={18} /></Tool>
      <Tool label="Nuotrauka" disabled={uploading} onClick={() => input.current?.click()}><ImageIcon size={18} /></Tool>
      <Tool label="YouTube vaizdo įrašas" onClick={addVideo}><YoutubeLogoIcon size={18} /></Tool>
      <Tool label="Skirtukas" onClick={() => editor.chain().focus().setHorizontalRule().run()}><MinusIcon size={18} /></Tool>
      <Tool label="Atšaukti" disabled={!state.canUndo} onClick={() => editor.chain().focus().undo().run()}><ArrowArcLeftIcon size={18} /></Tool>
      <Tool label="Grąžinti" disabled={!state.canRedo} onClick={() => editor.chain().focus().redo().run()}><ArrowArcRightIcon size={18} /></Tool>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => addImage(e.target.files?.[0])} />
    </div>
  );
}

/** Rich text field for an article body; emits HTML (cleaned again by the server on save). */
export function ArticleBodyEditor({ value, onChange, id }: BodyEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false } }), Image, Youtube.configure({ nocookie: true })],
    // Older plain-text bodies become paragraphs.
    content: /^\s*</.test(value) || value === "" ? value : value.split(/\n{2,}/).map((p) => `<p>${p.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</p>`).join(""),
    editorProps: { attributes: { ...(id ? { id } : {}), class: "article-body min-h-64 p-4 outline-none", "aria-label": "Straipsnio tekstas" } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
  });

  return (
    <div className={cn("border bg-background focus-within:ring-2 focus-within:ring-ring")}>
      {editor ? <Toolbar editor={editor} /> : <div className="min-h-11 border-b" />}
      <EditorContent editor={editor} />
    </div>
  );
}
