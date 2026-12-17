import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react"; import { ArrowUpRight, Bell, NotebookPen, Smartphone, UtensilsCrossed } from "lucide-react";
import { useAuth } from "../hooks/use-auth";
import {
  type Order,
  getOrders,
  subscribeToOrders,
  updateOrderStatus,
} from "../lib/orders-store";

export const Route = createFileRoute("/mesas")({
  component: MesasScreen,
});

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  recibido: { label: "Nuevo", cls: "bg-amber-500/20 text-amber-400 border-amber-500/40" },
  en_preparacion: { label: "Preparando", cls: "bg-blue-500/20 text-blue-400 border-blue-500/40" },
  listo: { label: "Listo", cls: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" },
  en_camino: { label: "En camino", cls: "bg-purple-500/20 text-purple-400 border-purple-500/40" },
};

function MesasScreen() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    setOrders(getOrders(user?.restaurantId));
    const unsub = subscribeToOrders((o) => setOrders(o));
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = orders.filter((o) => o.status !== "entregado" && o.status !== "cancelado");
  const mesas = active.filter((o) => o.type === "mesa");
  const otros = active.filter((o) => o.type !== "mesa");

  const handleDeliver = (orderId: string) => {
    updateOrderStatus(orderId, "entregado");
    setOrders(getOrders());
  };

  const OrderRow = ({ o }: { o: Order }) => {
    const pill = STATUS_LABELS[o.status] ?? STATUS_LABELS.recibido;
    return (
      <div className="bg-[#170f0a] border border-[#271911] rounded-2xl p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-serif text-lg font-black text-white">{o.tableName}</span>
            <span className="text-[11px] text-stone-400 block">
              #{o.orderNumber} · {new Date(o.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${pill.cls}`}>
            {pill.label}
          </span>
        </div>

        <div className="space-y-0.5">
          {o.items.map((it, i) => (
            <p key={i} className="text-xs text-stone-300">
              {it.qty}× {it.name}
            </p>
          ))}
        </div>

        {o.customerNotes && (
          <p className="text-[11px] text-amber-300/90 italic bg-amber-500/5 border border-amber-500/20 rounded-lg p-2">
            <NotebookPen className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {o.customerNotes}
          </p>
        )}

        <div className="flex items-center justify-between pt-1 border-t border-[#23150d]">
          <span className="text-sm font-black text-orange-500">${o.total}</span>
          {o.status === "listo" && o.type === "mesa" && (
            <button
              onClick={() => handleDeliver(o.id)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all cursor-pointer"
            >
              Marcar entregado
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0e0a07] text-white font-sans">
      <header className="bg-[#18110b] border-b border-[#2d1e15] px-6 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div>
          <h1 className="font-serif text-2xl font-black"><UtensilsCrossed className="mr-2 inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /> Sala / Mesas</h1>
          <p className="text-xs text-stone-400">{user?.name} · Comandas activas en tiempo real</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/cocina"
            target="_blank"
            className="px-4 py-2 rounded-xl border border-orange-500/40 text-orange-400 hover:bg-orange-500/10 text-xs font-bold"
          >
            KDS <ArrowUpRight className="ml-1 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" />
          </Link>
          <button
            onClick={logout}
            className="px-4 py-2 rounded-xl bg-[#22160e] text-stone-400 hover:text-white text-xs font-bold"
          >
            Salir
          </button>
        </div>
      </header>

      <main className="p-6 max-w-6xl mx-auto space-y-8">
        <section>
          <h2 className="font-serif text-xl font-black text-white mb-4">Mesas con pedidos ({mesas.length})</h2>
          {mesas.length === 0 ? (
            <p className="text-sm text-stone-500">No hay mesas con pedidos activos.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {mesas.map((o) => (
                <OrderRow key={o.id} o={o} />
              ))}
            </div>
          )}
        </section>

        {otros.length > 0 && (
          <section>
            <h2 className="font-serif text-xl font-black text-white mb-4">Llevar y domicilios ({otros.length})</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {otros.map((o) => (
                <OrderRow key={o.id} o={o} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
