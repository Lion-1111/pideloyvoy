import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { login, getAuth, type User } from "../lib/auth-store";

export const Route = createFileRoute("/login")({
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const user = login(email, password);
    if (user) {
      // Redirigir según rol
      setTimeout(() => {
        if (user.role === "super_admin") {
          navigate({ to: "/super-admin" });
        } else {
          navigate({ to: "/dashboard" });
        }
      }, 100);
    } else {
      setError("Credenciales incorrectas");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0906] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-[#140e09] border border-[#26170f] rounded-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-white mb-2">Iniciar Sesión</h1>
            <p className="text-sm text-stone-400">Sistema de Gestión de Restaurantes</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full bg-[#120b07] border border-[#2d1e15] rounded-xl px-4 py-3 text-sm text-white placeholder-stone-500 outline-none focus:border-orange-500 transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#120b07] border border-[#2d1e15] rounded-xl px-4 py-3 text-sm text-white placeholder-stone-500 outline-none focus:border-orange-500 transition-colors"
                required
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3">
                <p className="text-xs text-red-400 text-center">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Iniciando..." : "Entrar"}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#26170f]">
            <p className="text-xs text-stone-500 text-center mb-3">Cuentas de prueba:</p>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-stone-400">
                <span>Mesero:</span>
                <span className="text-stone-300">mesero@demo.com</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Cocina:</span>
                <span className="text-stone-300">cocina@demo.com</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Repartidor:</span>
                <span className="text-stone-300">repartidor@demo.com</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Cajero:</span>
                <span className="text-stone-300">cajero@demo.com</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Gerente:</span>
                <span className="text-stone-300">gerente@demo.com</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Super Admin:</span>
                <span className="text-stone-300">admin@saas.com</span>
              </div>
            </div>
            <p className="text-xs text-stone-600 text-center mt-3">(Cualquier contraseña funciona en demo)</p>
          </div>
        </div>

        <div className="mt-4 text-center">
          <a
            href="/"
            className="text-xs text-stone-500 hover:text-stone-300 transition-colors"
          >
            Volver al menú público
          </a>
        </div>
      </div>
    </div>
  );
}
