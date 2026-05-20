import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Mail, MessageCircle, Instagram, Loader2 } from "lucide-react";
import { Footer } from "@/components/wh/Footer";
import { Header } from "@/components/wh/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { notifyError, notifySuccess } from "@/lib/notify";
import { useLocale, useT } from "@/components/i18n/LocaleProvider";
import { submitContactMessage } from "@/lib/contact.functions";

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: "Contato — Way Home" },
      { name: "description", content: "Fale com a Way Home: WhatsApp, e-mail, Instagram e formulário direto." },
      { property: "og:title", content: "Contato — Way Home" },
      { property: "og:description", content: "Fale com a Way Home." },
      { property: "og:url", content: "/contato" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "/contato" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const t = useT();
  const { locale } = useLocale();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const schema = z.object({
      name: z.string().trim().min(2, t("contact.form.nameError")).max(100),
      email: z.string().trim().email(t("contact.form.emailError")).max(255),
      phone: z.string().trim().max(40).optional(),
      subject: z.string().trim().max(200).optional(),
      message: z.string().trim().min(10, t("contact.form.messageError")).max(1000),
    });

    const r = schema.safeParse({ name, email, phone, subject, message });
    if (!r.success) { notifyError(r.error.issues[0]?.message ?? t("contact.form.checkFields")); return; }
    setSending(true);
    try {
      await submitContactMessage({
        data: {
          name: r.data.name,
          email: r.data.email,
          phone: r.data.phone || "",
          subject: r.data.subject || "",
          message: r.data.message,
          locale: (locale as "pt-BR" | "en" | "es") ?? "pt-BR",
        },
      });
      notifySuccess(t("contact.form.saved"));
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch (err) {
      console.error(err);
      notifyError(t("contact.form.saveError"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <main className="container-wh grid gap-12 py-16 md:py-20 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">{t("contact.tagline")}</p>
          <h1 className="mt-3 font-display text-5xl md:text-6xl font-black leading-[1.05]">
            {t("contact.title1")}<br /><span className="text-brand">{t("contact.title2")}</span>
          </h1>
          <p className="mt-5 text-ink-soft">{t("contact.subtitle")}</p>

          <div className="mt-8 space-y-3">
            <a href="https://wa.link/q7bfzu" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-line p-4 hover:border-brand transition">
              <MessageCircle className="text-brand" size={20} />
              <div>
                <p className="text-xs uppercase tracking-widest text-ink-soft">WhatsApp</p>
                <p className="font-bold">{t("contact.channels.whatsapp")}</p>
                <p className="text-xs text-ink-soft">{t("contact.channels.whatsappDesc")}</p>
              </div>
            </a>
            <a href="mailto:wayhomeoficial@gmail.com" className="flex items-center gap-3 rounded-xl border border-line p-4 hover:border-brand transition">
              <Mail className="text-brand" size={20} />
              <div>
                <p className="text-xs uppercase tracking-widest text-ink-soft">E-mail</p>
                <p className="font-bold">wayhomeoficial@gmail.com</p>
                <p className="text-xs text-ink-soft">{t("contact.channels.emailDesc")}</p>
              </div>
            </a>
            <a href="https://www.instagram.com/wayhomeoficial/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-line p-4 hover:border-brand transition">
              <Instagram className="text-brand" size={20} />
              <div>
                <p className="text-xs uppercase tracking-widest text-ink-soft">Instagram</p>
                <p className="font-bold">@wayhomeoficial</p>
                <p className="text-xs text-ink-soft">{t("contact.channels.instagramDesc")}</p>
              </div>
            </a>
          </div>
        </div>

        <form onSubmit={onSubmit} className="rounded-2xl border border-line bg-card p-6 md:p-8 space-y-4">
          <h2 className="font-display text-2xl font-bold">{t("contact.form.title")}</h2>
          <div>
            <Label htmlFor="c-name">{t("contact.form.name")}</Label>
            <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
          </div>
          <div>
            <Label htmlFor="c-email">{t("contact.form.email")}</Label>
            <Input id="c-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} required />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="c-phone">{t("contact.form.phone")}</Label>
              <Input id="c-phone" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} placeholder={t("contact.form.phonePlaceholder")} />
            </div>
            <div>
              <Label htmlFor="c-subject">{t("contact.form.subject")}</Label>
              <Input id="c-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} placeholder={t("contact.form.subjectPlaceholder")} />
            </div>
          </div>
          <div>
            <Label htmlFor="c-msg">{t("contact.form.message")}</Label>
            <textarea
              id="c-msg"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              rows={6}
              required
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <p className="mt-1 text-xs text-ink-soft">{message.length}/1000</p>
          </div>
          <Button type="submit" disabled={sending} className="w-full">
            {sending ? <Loader2 className="animate-spin" size={16} /> : t("contact.form.send")}
          </Button>
        </form>
      </main>

      <Footer />
    </div>
  );
}