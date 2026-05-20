import * as React from "react";
import { Link } from "@tanstack/react-router";

const KEY = "wh-cookie-consent";

export function CookieBanner() {
  const [show, setShow] = React.useState(false);

  React.useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {}
  }, []);

  if (!show) return null;

  const accept = (value: "all" | "essential") => {
    try {
      localStorage.setItem(KEY, value);
    } catch {}
    setShow(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed bottom-4 inset-x-4 md:bottom-6 md:right-6 md:left-auto md:max-w-md z-[60] rounded-2xl border border-border bg-card text-card-foreground shadow-2xl p-4 md:p-5 animate-fade-in"
    >
      <p className="text-sm leading-relaxed">
        Usamos cookies essenciais para o funcionamento do site e cookies opcionais
        para melhorar sua experiência. Veja a nossa{" "}
        <Link to="/cookies" className="text-brand underline-offset-4 hover:underline">
          Política de Cookies
        </Link>
        .
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => accept("all")}
          className="px-3 py-2 rounded-full bg-brand text-brand-foreground text-xs font-bold uppercase tracking-wider cursor-pointer hover:opacity-90 transition"
        >
          Ok
        </button>
        <button
          onClick={() => accept("essential")}
          className="px-3 py-2 rounded-full border border-border text-foreground text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-accent transition"
        >
          Saber mais
        </button>
      </div>
    </div>
  );
}