/**
 * Página de avaliação autenticada — 1 avaliação por pedido pago.
 * O usuário recebe o link após a experiência. Submete via server function
 * que valida ownership do pedido e status pago (trigger no banco).
 */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star, ArrowLeft, CheckCircle2, Image as ImageIcon, X, Loader2 } from "lucide-react";
import { notifyError, notifySuccess } from "@/lib/notify";
import { PublicErrorBoundary } from "@/components/errors/PublicErrorBoundary";
import { supabase } from "@/integrations/supabase/client";
import { getMyReview, submitReview } from "@/lib/reviews.functions";
import { Header } from "@/components/wh/Header";

export const Route = createFileRoute("/avaliar/$orderId")({
  component: ReviewPage,
  errorComponent: ({ error, reset }) => (
    <PublicErrorBoundary
      error={error}
      reset={reset}
      title="Erro ao carregar avaliação"
      homeLabel="Meus pedidos"
      homeTo="/conta/pedidos"
    />
  ),
});

type Existing = {
  rating: number;
  title: string | null;
  comment: string | null;
  display_name: string | null;
  city: string | null;
  avatar_url: string | null;
  photos: string[];
  video_url: string | null;
  status: string;
  experience_date?: string | null;
};

async function uploadToMedia(file: File): Promise<string> {
  const ext = file.name.split(".").pop() || "jpg";
  const path = `reviews/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("media-public")
    .upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("media-public").getPublicUrl(path);
  return data.publicUrl;
}

function ReviewPage() {
  const { orderId } = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [experienceDate, setExperienceDate] = useState("");
  const [checkedInAt, setCheckedInAt] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [eventEndsAt, setEventEndsAt] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [existing, setExisting] = useState<Existing | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    (async () => {
      try {
        const { data: ord } = await supabase
          .from("orders")
          .select("status,checked_in_at,metadata")
          .eq("id", orderId)
          .maybeSingle();
        if (ord) {
          setOrderStatus((ord as { status: string }).status);
          const ci = (ord as { checked_in_at: string | null }).checked_in_at;
          setCheckedInAt(ci);
          if (ci && !experienceDate) setExperienceDate(ci.slice(0, 10));
          // Resolve event_ends_at a partir do product_slug salvo em metadata.
          const meta = (ord as { metadata: Record<string, unknown> | null }).metadata ?? {};
          const slug = String((meta as Record<string, unknown>).product_slug ?? "");
          if (slug) {
            const { data: prod } = await supabase
              .from("products")
              .select("event_ends_at,event_date")
              .eq("slug", slug)
              .maybeSingle();
            const ends = (prod as { event_ends_at?: string | null } | null)?.event_ends_at;
            const fallback = (prod as { event_date?: string | null } | null)?.event_date;
            setEventEndsAt(ends ?? (fallback ? `${fallback}T23:59:59-03:00` : null));
          }
        }
        const { review } = await getMyReview({ data: { orderId } });
        if (review) {
          const r = review as Existing;
          setExisting(r);
          setRating(r.rating);
          setTitle(r.title ?? "");
          setComment(r.comment ?? "");
          setDisplayName(r.display_name ?? "");
          setCity(r.city ?? "");
          setAvatarUrl(r.avatar_url ?? "");
          setPhotos(r.photos ?? []);
          setVideoUrl(r.video_url ?? "");
          if (r.experience_date) setExperienceDate(r.experience_date);
        } else {
          // Pré-preenche nome a partir do perfil
          const { data: p } = await supabase
            .from("profiles")
            .select("display_name, full_name, avatar_url")
            .eq("id", user.id)
            .maybeSingle();
          if (p) {
            setDisplayName(p.display_name || p.full_name || "");
            setAvatarUrl(p.avatar_url ?? "");
          }
        }
      } catch (e) {
        // segue mesmo se a busca falhar
      }
      setLoaded(true);
    })();
  }, [authLoading, user, orderId, navigate]);

  const handlePhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const remaining = 5 - photos.length;
      const list = Array.from(files).slice(0, remaining);
      const urls = await Promise.all(list.map(uploadToMedia));
      setPhotos((p) => [...p, ...urls]);
    } catch (e) {
      notifyError(e);
    }
    setUploading(false);
  };

  const handleAvatar = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadToMedia(file);
      setAvatarUrl(url);
    } catch (e) {
      notifyError(e);
    }
    setUploading(false);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (rating < 1) {
      notifyError("Escolha de 1 a 5 estrelas.");
      return;
    }
    setSubmitting(true);
    try {
      await submitReview({
        data: {
          orderId,
          rating,
          title: title.trim() || null,
          comment: comment.trim() || null,
          displayName: displayName.trim() || null,
          city: city.trim() || null,
          avatarUrl: avatarUrl.trim() || null,
          photos,
          videoUrl: videoUrl.trim() || null,
          experienceDate: experienceDate || null,
        },
      });
      notifySuccess("Obrigado! Sua avaliação está em moderação.");
      navigate({ to: "/conta/pedidos/$id", params: { id: orderId } });
    } catch (err: any) {
      notifyError(err?.message ?? err);
    }
    setSubmitting(false);
  };

  if (!loaded)
    return (
      <div className="min-h-screen grid place-items-center text-sm text-muted-foreground">
        Carregando…
      </div>
    );

  const canReview = orderStatus === "paid" && !!checkedInAt;
  const eventEnded = !eventEndsAt || new Date(eventEndsAt).getTime() <= Date.now();
  if (!canReview || !eventEnded) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-28 md:pt-32 pb-10 px-4">
        <Header />
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
          <Link
            to="/conta/pedidos/$id"
            params={{ id: orderId }}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={14} /> Voltar ao pedido
          </Link>
          <Card className="p-6 space-y-2">
            <h1 className="font-display text-2xl font-extrabold">Avaliação ainda indisponível</h1>
            {!canReview ? (
              <p className="text-sm text-muted-foreground">
                Você só poderá avaliar este pedido após o check-in no evento. Assim que sua
                presença for confirmada, liberamos o formulário automaticamente.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                A avaliação será liberada após o término do evento
                {eventEndsAt
                  ? ` (${new Date(eventEndsAt).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })})`
                  : ""}
                . Volte aqui em breve para compartilhar sua experiência.
              </p>
            )}
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pt-28 md:pt-32 pb-10 px-4">
      <Header />
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        <Link
          to="/conta/pedidos/$id"
          params={{ id: orderId }}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} /> Voltar ao pedido
        </Link>

        <header>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold">Avalie sua experiência</h1>
          <p className="text-muted-foreground mt-2">
            Conte como foi viver o festival com a Way Home. Sua avaliação passa por moderação antes de ser publicada.
          </p>
        </header>

        {existing?.status === "approved" && (
          <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm">
            <CheckCircle2 size={16} className="text-green-500" />
            <span>Sua avaliação já foi publicada. Você pode atualizá-la abaixo.</span>
          </div>
        )}

        <Card className="p-6">
          <form onSubmit={submit} className="space-y-6">
            {/* Nota */}
            <div>
              <p className="text-sm font-semibold mb-3">Sua nota</p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => {
                  const filled = (hover || rating) >= n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onMouseEnter={() => setHover(n)}
                      onMouseLeave={() => setHover(0)}
                      onClick={() => setRating(n)}
                      className="cursor-pointer p-1 transition-transform hover:scale-110"
                      aria-label={`${n} estrela${n > 1 ? "s" : ""}`}
                    >
                      <Star
                        size={32}
                        className={filled ? "text-brand fill-brand" : "text-muted-foreground"}
                      />
                    </button>
                  );
                })}
                {rating > 0 && <span className="ml-3 text-sm text-muted-foreground">{rating}/5</span>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="dn" className="text-xs">Como você quer aparecer</Label>
                <Input id="dn" maxLength={120} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Ex: Marina S." />
              </div>
              <div className="space-y-1">
                <Label htmlFor="city" className="text-xs">Cidade (opcional)</Label>
                <Input id="city" maxLength={120} value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ex: São Paulo, SP" />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="title" className="text-xs">Título da avaliação (opcional)</Label>
              <Input id="title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Uma noite inesquecível" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="exp-date" className="text-xs">Data da experiência</Label>
              <Input
                id="exp-date"
                type="date"
                value={experienceDate}
                onChange={(e) => setExperienceDate(e.target.value)}
                max={new Date().toISOString().slice(0, 10)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="comment" className="text-xs">Seu comentário</Label>
              <Textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={5}
                maxLength={2000}
                placeholder="Conte os destaques: estrutura, transfer, atendimento, momentos inesquecíveis…"
              />
              <p className="text-xs text-muted-foreground text-right">{comment.length}/2000</p>
            </div>

            {/* Avatar */}
            <div className="space-y-2">
              <Label className="text-xs">Sua foto de perfil (opcional)</Label>
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-full bg-muted overflow-hidden flex items-center justify-center">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <label className="cursor-pointer inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent">
                  Escolher imagem
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleAvatar(e.target.files?.[0] ?? null)}
                  />
                </label>
                {avatarUrl && (
                  <button type="button" onClick={() => setAvatarUrl("")} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
                    <X size={12} /> remover
                  </button>
                )}
              </div>
            </div>

            {/* Fotos da experiência */}
            <div className="space-y-2">
              <Label className="text-xs">Fotos da experiência (até 5)</Label>
              <div className="grid grid-cols-3 gap-2">
                {photos.map((p, i) => (
                  <div key={i} className="relative aspect-square overflow-hidden rounded-md">
                    <img src={p} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((arr) => arr.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 rounded-full bg-black/70 text-white p-1"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {photos.length < 5 && (
                  <label className="aspect-square cursor-pointer rounded-md border border-dashed flex flex-col items-center justify-center text-xs text-muted-foreground hover:bg-accent">
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ImageIcon className="h-4 w-4 mb-1" /> Adicionar</>}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotos(e.target.files)}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Vídeo (URL) */}
            <div className="space-y-1">
              <Label htmlFor="video" className="text-xs">Link de vídeo (YouTube, Instagram, etc.)</Label>
              <Input id="video" type="url" maxLength={500} value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://…" />
            </div>

            <Button
              type="submit"
              disabled={submitting || uploading || rating < 1}
              className="bg-brand text-brand-foreground hover:bg-brand/90"
            >
              {submitting ? "Enviando…" : existing ? "Atualizar avaliação" : "Enviar avaliação"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
