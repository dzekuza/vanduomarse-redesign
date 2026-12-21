"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImageIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { ArticleBodyEditor } from "./article-body-editor";
import { FormField } from "../form-field";
import { deleteArticle, saveArticle, uploadArticleImage } from "@/app/admin/article-actions";
import { articleInputSchema, slugify, type Article, type ArticleInput } from "@/lib/articles";
import { resizeImage } from "@/lib/image-resize";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const blank: ArticleInput = { id: null, title: "", slug: "", excerpt: "", body: "", coverUrl: null, coverAlt: "", published: false };

const fromArticle = (a: Article): ArticleInput => ({
  id: a.id,
  title: a.title,
  slug: a.slug,
  excerpt: a.excerpt,
  body: a.body,
  coverUrl: a.coverUrl,
  coverAlt: a.coverAlt,
  published: a.published,
});

/** The form for one article: texts, cover, and the publish switch. */
export function ArticleEditor({ article, onClose }: { article?: Article; onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { register, control, handleSubmit, setValue, formState } = useForm<ArticleInput>({
    resolver: zodResolver(articleInputSchema),
    defaultValues: article ? fromArticle(article) : blank,
  });
  const { errors } = formState;
  const [coverUrl, coverAlt, title, slug] = useWatch({ control, name: ["coverUrl", "coverAlt", "title", "slug"] });

  const save = handleSubmit(async (values) => {
    setBusy(true);
    const result = await saveArticle(values);
    setBusy(false);
    if ("error" in result) return toast.error(result.error.message);
    toast.success(values.published ? "Straipsnis paskelbtas" : "Straipsnis išsaugotas");
    router.refresh();
    onClose();
  });

  async function remove() {
    if (!article || !window.confirm("Ištrinti straipsnį? Veiksmo atšaukti negalima.")) return;
    setBusy(true);
    const result = await deleteArticle(article.id);
    setBusy(false);
    if ("error" in result) return toast.error(result.error.message);
    toast.success("Straipsnis ištrintas");
    router.refresh();
    onClose();
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    const form = new FormData();
    form.append("file", await resizeImage(file));
    const result = await uploadArticleImage(form);
    setBusy(false);
    if (input.current) input.current.value = "";
    if ("error" in result) return toast.error(result.error.message);
    setValue("coverUrl", result.data.src, { shouldDirty: true });
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <div className="lg:col-span-2">
      <Card>
        <CardHeader>
          <CardTitle>Tekstas</CardTitle>
          <CardDescription>Pavadinimas, trumpas aprašas sąrašui ir pats straipsnis.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField id="title" label="Pavadinimas" error={errors.title?.message}>
            <Input id="title" className="min-h-11" aria-invalid={!!errors.title} {...register("title")} />
          </FormField>
          <FormField id="slug" label="Nuoroda (neprivaloma)" error={errors.slug?.message} hint={`/straipsniai/${slug || slugify(title) || "…"}. Tuščią paliekus sudaroma iš pavadinimo.`}>
            <Input id="slug" className="min-h-11" aria-invalid={!!errors.slug} {...register("slug")} />
          </FormField>
          <FormField id="excerpt" label="Santrauka (neprivaloma)" error={errors.excerpt?.message} hint="Iki 300 simbolių. Rodoma sąraše ir paieškoje.">
            <Textarea id="excerpt" className="min-h-16" {...register("excerpt")} />
          </FormField>
          <FormField id="body" label="Straipsnis" error={errors.body?.message} hint="Naudokite įrankių juostą: antraštės, sąrašai, nuorodos, nuotraukos ir YouTube vaizdo įrašai.">
            <Controller control={control} name="body" render={({ field }) => <ArticleBodyEditor id="body" value={field.value} onChange={field.onChange} />} />
          </FormField>
        </CardContent>
      </Card>
        </div>
        <aside className="space-y-6 lg:sticky lg:top-6">
      <Card>
        <CardContent className="flex items-center justify-between gap-4">
          <div>
            <p className="font-medium">Paskelbti</p>
            <p className="text-sm text-muted-foreground">Išjungtas straipsnis lieka juodraščiu ir viešai nematomas.</p>
          </div>
          <Controller control={control} name="published" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Paskelbti" />} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Viršelis</CardTitle>
          <CardDescription>Nuotrauka sąraše ir straipsnio viršuje. Sumažinama automatiškai.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {coverUrl ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-muted">
              <Image src={coverUrl} alt={coverAlt || "Viršelis"} fill sizes="(min-width: 1024px) 24rem, 100vw" className="object-cover" />
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
              className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
            >
              <ImageIcon size={32} aria-hidden />
              {busy ? "Keliama…" : "Įkelti viršelio nuotrauką"}
            </button>
          )}
          <div className="flex flex-wrap gap-2">
            {coverUrl ? (
              <>
                <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={() => input.current?.click()}>
                  <UploadSimpleIcon size={18} /> Pakeisti
                </Button>
                <Button type="button" variant="ghost" className="min-h-11" onClick={() => setValue("coverUrl", null, { shouldDirty: true })}>
                  Pašalinti
                </Button>
              </>
            ) : null}
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => upload(e.target.files?.[0])} />
          </div>
          <FormField id="coverAlt" label="Nuotraukos aprašymas (alt)" error={errors.coverAlt?.message}>
            <Input id="coverAlt" className="min-h-11" placeholder="Ką rodo nuotrauka" {...register("coverAlt")} />
          </FormField>
        </CardContent>
      </Card>
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t bg-background py-3">
        {article ? (
          <Button type="button" variant="ghost" className="mr-auto min-h-11 text-destructive" disabled={busy} onClick={remove}>
            Ištrinti
          </Button>
        ) : null}
        <Button type="button" variant="ghost" className="min-h-11" disabled={busy} onClick={onClose}>
          Atšaukti
        </Button>
        <Button type="submit" className="min-h-11" disabled={busy}>
          {busy ? "Saugoma…" : "Išsaugoti"}
        </Button>
      </div>
    </form>
  );
}
