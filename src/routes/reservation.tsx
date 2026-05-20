import { Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { ReservationProvider } from "@/hooks/use-reservation";
import { PublicErrorBoundary } from "@/components/errors/PublicErrorBoundary";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/reservation")({
  head: () => ({
    meta: [
      { title: "Fazer reserva — Way Home" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ReservationLayout,
  errorComponent: ({ error, reset }) => (
    <PublicErrorBoundary error={error} reset={reset} title="Erro na reserva" />
  ),
});

function ReservationLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      if (notifiedRef.current) return;
      notifiedRef.current = true;
      const redirect = location.pathname + (location.searchStr || "");
      toast.info("Faça login para continuar sua reserva", {
        id: "reservation-login-required",
        description: "Seus dados ficarão salvos como rascunho na sua conta.",
      });
      navigate({ to: "/login", search: { redirect }, replace: true });
    }
  }, [user, loading, navigate, location.pathname, location.searchStr]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  return (
    <ReservationProvider>
      <Outlet />
    </ReservationProvider>
  );
}