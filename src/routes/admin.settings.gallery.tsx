/**
 * Editor da página Galeria — hero (slides + textos), seção de vídeos
 * e catálogo de fotos. Persiste em site_settings (key="gallery").
 */
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Loader2, Plus, Trash2, GripVertical } from "lucide-react";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { GalleryConfig, GalleryVideo } from "@/lib/gallery.functions";

export const Route = createFileRoute("/admin/settings/gallery")({
  component: GalleryAdminPage,
});

const DEFAULT: GalleryConfig = {
  hero: {
    eyebrow: "Galeria Way Home",
    title: "A atmosfera do festival,",
    titleHighlight: "eternizada em imagens.",
    subtitle:
      "Cada momento, suíte, sorriso e amanhecer. Veja como é viver Tomorrowland com a Way Home.",
    slides: [],
  },
  videos: {
    eyebrow: "Reels & Stories",
    title: "Vídeos",
    subtitle: "Pequenas histórias gravadas direto da pista do Tomorrowland",
    items: [],
  },
  photos: {
    eyebrow: "Catálogo",
    title: "Fotos da experiência",
    subtitle: "Selecione uma imagem para ampliar e explorar os detalhes.",
    items: [],
  },
};

function GalleryAdminPage() {
  const router = useRouter();
  const [cfg, setCfg] = useState<GalleryConfig>(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "gallery")
        .maybeSingle();
      if (data?.value) {
        const v = data.value as Partial<GalleryConfig>;
        setCfg({
          hero: { ...DEFAULT.hero, ...(v.hero ?? {}) },
          videos: { ...DEFAULT.videos, ...(v.videos ?? {}) },
          photos: { ...DEFAULT.photos, ...(v.photos ?? {}) },
        });
      }
      setLoading(false);
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key: "gallery", value: cfg as never }, { onConflict: "key" });
    setSaving(false);
    if (error) return notifyError(error);
    void router.invalidate();
    notifySuccess("Galeria salva");
  };

  if (loading) return <div className="p-8 text-muted-foreground">Carregando...</div>;

  // Helpers
  const updateHero = (patch: Partial<GalleryConfig["hero"]>) =>
    setCfg({ ...cfg, hero: { ...cfg.hero, ...patch } });
  const updateVideos = (patch: Partial<GalleryConfig["videos"]>) =>
    setCfg({ ...cfg, videos: { ...cfg.videos, ...patch } });
  const updatePhotos = (patch: Partial<GalleryConfig["photos"]>) =>
    setCfg({ ...cfg, photos: { ...cfg.photos, ...patch } });

  return (
    <div className="max-w-5xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Galeria</h2>
          <p className="text-sm text-muted-foreground">
            Configure hero, vídeos e fotos da página /galeria.
          </p>
        </div>
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Salvar alterações
        </Button>
      </div>

      <Tabs defaultValue="hero" className="space-y-4">
        <TabsList>
          <TabsTrigger value="hero">Hero</TabsTrigger>
          <TabsTrigger value="videos">Vídeos</TabsTrigger>
          <TabsTrigger value="photos">Fotos</TabsTrigger>
        </TabsList>

        {/* HERO */}
        <TabsContent value="hero" className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Textos do hero</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Field label="Eyebrow (chip)">
                <Input value={cfg.hero.eyebrow} onChange={(e) => updateHero({ eyebrow: e.target.value })} />
              </Field>
              <Field label="Título (linha 1)">
                <Input value={cfg.hero.title} onChange={(e) => updateHero({ title: e.target.value })} />
              </Field>
              <Field label="Destaque (linha 2, em rosa)">
                <Input value={cfg.hero.titleHighlight} onChange={(e) => updateHero({ titleHighlight: e.target.value })} />
              </Field>
              <Field label="Subtítulo">
                <Textarea rows={3} value={cfg.hero.subtitle} onChange={(e) => updateHero({ subtitle: e.target.value })} />
              </Field>
            </CardContent>
          </Card>

          <ImageListCard
            title="Slides do hero (rotação automática)"
            hint="Cada imagem entra e sai com fade. Recomendado: 1920×1080."
            items={cfg.hero.slides}
            onChange={(slides) => updateHero({ slides })}
          />
        </TabsContent>

        {/* VIDEOS */}
        <TabsContent value="videos" className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Textos da seção Vídeos</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Field label="Eyebrow">
                <Input value={cfg.videos.eyebrow} onChange={(e) => updateVideos({ eyebrow: e.target.value })} />
              </Field>
              <Field label="Título">
                <Input value={cfg.videos.title} onChange={(e) => updateVideos({ title: e.target.value })} />
              </Field>
              <Field label="Subtítulo">
                <Textarea rows={2} value={cfg.videos.subtitle} onChange={(e) => updateVideos({ subtitle: e.target.value })} />
              </Field>
            </CardContent>
          </Card>

          <VideoListCard
            items={cfg.videos.items}
            onChange={(items) => updateVideos({ items })}
          />
        </TabsContent>

        {/* PHOTOS */}
        <TabsContent value="photos" className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Textos da seção Fotos</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Field label="Eyebrow">
                <Input value={cfg.photos.eyebrow} onChange={(e) => updatePhotos({ eyebrow: e.target.value })} />
              </Field>
              <Field label="Título">
                <Input value={cfg.photos.title} onChange={(e) => updatePhotos({ title: e.target.value })} />
              </Field>
              <Field label="Subtítulo">
                <Textarea rows={2} value={cfg.photos.subtitle} onChange={(e) => updatePhotos({ subtitle: e.target.value })} />
              </Field>
            </CardContent>
          </Card>

          <ImageListCard
            title="Fotos do catálogo"
            hint="Aparecem em grade editorial. Recomendado: imagens com pelo menos 1200px."
            items={cfg.photos.items}
            onChange={(items) => updatePhotos({ items })}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wide text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function move<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr;
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function ImageListCard({
  title,
  hint,
  items,
  onChange,
}: {
  title: string;
  hint?: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const add = () => onChange([...items, ""]);
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const update = (i: number, url: string) => onChange(items.map((it, idx) => (idx === i ? url : it)));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <Button size="sm" variant="outline" onClick={add}>
          <Plus className="mr-2 h-4 w-4" /> Adicionar
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhuma imagem cadastrada — usando defaults da página.
          </p>
        )}
        {items.map((url, i) => (
          <div key={i} className="flex items-start gap-3 rounded-lg border p-3">
            <div className="flex flex-col gap-1 pt-1 text-muted-foreground">
              <button
                type="button"
                title="Mover para cima"
                className="text-xs hover:text-foreground"
                onClick={() => onChange(move(items, i, i - 1))}
              >▲</button>
              <GripVertical className="h-4 w-4" />
              <button
                type="button"
                title="Mover para baixo"
                className="text-xs hover:text-foreground"
                onClick={() => onChange(move(items, i, i + 1))}
              >▼</button>
            </div>
            <div className="flex-1">
              <MediaPicker value={url} onChange={(u) => update(i, u)} />
            </div>
            <Button size="icon" variant="ghost" onClick={() => remove(i)} aria-label="Remover">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function VideoListCard({
  items,
  onChange,
}: {
  items: GalleryVideo[];
  onChange: (items: GalleryVideo[]) => void;
}) {
  const add = () =>
    onChange([
      ...items,
      { id: `v${Date.now()}`, title: "Novo vídeo", poster: "", src: "" },
    ]);
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const update = (i: number, patch: Partial<GalleryVideo>) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">Vídeos verticais (9:16)</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Capa (poster) + URL do vídeo (.mp4/.webm). Ao clicar, abre em modal com autoplay.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={add}>
          <Plus className="mr-2 h-4 w-4" /> Adicionar vídeo
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhum vídeo cadastrado — usando placeholders da página.
          </p>
        )}
        {items.map((v, i) => (
          <div key={v.id} className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <button onClick={() => onChange(move(items, i, i - 1))} className="hover:text-foreground">▲</button>
                <button onClick={() => onChange(move(items, i, i + 1))} className="hover:text-foreground">▼</button>
                <span>#{i + 1}</span>
              </div>
              <Button size="icon" variant="ghost" onClick={() => remove(i)} aria-label="Remover">
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Título">
                <Input value={v.title} onChange={(e) => update(i, { title: e.target.value })} />
              </Field>
              <Field label="ID interno">
                <Input value={v.id} onChange={(e) => update(i, { id: e.target.value })} />
              </Field>
            </div>
            <Field label="Imagem de capa (poster)">
              <MediaPicker value={v.poster} onChange={(u) => update(i, { poster: u })} />
            </Field>
            <Field label="Arquivo de vídeo (.mp4/.webm)">
              <MediaPicker
                value={v.src ?? ""}
                onChange={(u) => update(i, { src: u })}
                accept="video/*"
                kind="video"
              />
            </Field>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}