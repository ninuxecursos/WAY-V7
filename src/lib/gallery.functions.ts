/**
 * Server function que busca a configuração da página Galeria
 * (hero, fotos, vídeos e textos) em site_settings.
 */
import { createServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

export interface GalleryVideo {
  id: string;
  title: string;
  poster: string;
  src?: string;
}

export interface GalleryConfig {
  hero: {
    eyebrow: string;
    title: string;
    titleHighlight: string;
    subtitle: string;
    slides: string[];
  };
  videos: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: GalleryVideo[];
  };
  photos: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: string[];
  };
}

export interface GalleryPayload {
  json: string;
}

export const getGallery = createServerFn({ method: "GET" }).handler(
  async (): Promise<GalleryPayload> => {
    const withTimeout = <T,>(p: PromiseLike<T>, ms = 1500): Promise<T> =>
      Promise.race([
        Promise.resolve(p),
        new Promise<T>((_, rej) => setTimeout(() => rej(new Error("supabase-timeout")), ms)),
      ]);
    try {
      const { data } = await withTimeout(
        supabase.from("site_settings").select("value").eq("key", "gallery").maybeSingle(),
      );
      const value = (data?.value as Record<string, unknown> | undefined) ?? {};
      return { json: JSON.stringify(value) };
    } catch {
      return { json: "{}" };
    }
  },
);