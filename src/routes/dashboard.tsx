import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getAuth } from "../lib/auth-store";

export const Route = createFileRoute("/dashboard")({
  component: DashboardRedirect,
});

function DashboardRedirect() {
  const navigate = useNavigate();
  const auth = getAuth();

  useEffect(() => {
    if (!auth.isAuthenticated || !auth.user) {
      navigate({ to: "/login" });
      return;
    }

    // Redirigir según rol
    switch (auth.user.role) {
      case "mesero":
        navigate({ to: "/mesas" });
        break;
      case "cocina":
        navigate({ to: "/cocina" });
        break;
      case "repartidor":
        navigate({ to: "/repartidor" });
        break;
      case "cajero":
        navigate({ to: "/caja" });
        break;
      case "gerente":
        navigate({ to: "/admin" });
        break;
      case "super_admin":
        navigate({ to: "/super-admin" });
        break;
      default:
        navigate({ to: "/login" });
    }
  }, [auth, navigate]);

  return (
    <div className="min-h-screen bg-[#0d0906] flex items-center justify-center">
      <p className="text-stone-400">Redirigiendo...</p>
    </div>
  );
}
