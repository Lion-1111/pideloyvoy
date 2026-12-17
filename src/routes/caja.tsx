import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react"; import { Banknote, Motorbike, CircleX, ClipboardList, CreditCard, RefreshCw, Trophy, Wallet } from "lucide-react";
import { useAuth } from "../hooks/use-auth";
import { type Order, getOrders, subscribeToOrders } from "../lib/orders-store";

export const Route = createFileRoute("/caja")({
  component: CajaScreen,
});

function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

const PAYMENT_LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
};

function CajaScreen() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    setOrders(getOrders(user?.restaurantId));
    const unsub = subscribeToOrders((o) => setOrders(o));
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const today = orders.filter((o) => isToday(o.createdAt));
  const validToday = today.filter((o) => o.status !== "cancelado");
  const cancelled = orders.filter((o) => o.status === "cancelado");

  const salesToday = validToday.reduce((s, o) => s + o.total, 0);
  const avgTicket = validToday.length > 0 ? Math.round(salesToday / validToday.length) : 0;

  // Ventas por método de pago (domicilio/llevar traen método; mesa se cobra en sitio)
  const byPayment: Record<string, number> = {};
  validToday.forEach((o) => {
    const method = o.deliveryInfo?.paymentMethod ?? (o.type === "mesa" ? "mesa" : "efectivo");
    byPayment[method] = (byPayment[method] ?? 0) + o.total;
  });

  // Productos más vendidos (top 5)
  const itemCounts: Record<string, { name: string; qty: number; revenue: number }> = {};
  validToday.forEach((o) =>
    o.items.forEach((i) => {
      if (!itemCounts[i.id]) itemCounts[i.id] = { name: i.name, qty: 0, revenue: 0 };
      itemCounts[i.id].qty += i.qty;
      itemCounts[i.id].revenue += i.price * i.qty;
    })
  );
  const topProducts = Object.values(itemCounts)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  // Efectivo por repartidor (entregas en efectivo)
  const cashByDriver: Record<string, number> = {};
  const deliveriesByDriver: Record<string, number> = {};
  validToday.forEach((o) => {
    if (o.type === "domicilio" && o.driverName && o.status === "entregado") {
      deliveriesByDriver[o.driverName] = (deliveriesByDriver[o.driverName] ?? 0) + 1;
      if (o.deliveryInfo?.paymentMethod === "efectivo" || !o.deliveryInfo?.paymentMethod) {
        cashByDriver[o.driverName] = (cashByDriver[o.driverName] ?? 0) + o.total;
      }
    }
  });

  const cancelledToday = cancelled.filter((o) => isToday(o.createdAt));

  return (
    <div className="min-h-screen bg-[#0e0a07] text-white font-sans">
      <header className="bg-[#18110b] border-b border-[#2d1e15] px-6 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div>
          <h1 className="font-serif text-2xl font-black"><Wallet className="mr-2 inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /> Caja y Reportes</h1>
          <p className="text-xs text-stone-400">{user?.name} · {new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/admin"
            className="px-4 py-2 rounded-xl bg-[#22160e] text-stone-300 hover:text-white text-xs font-bold"
          >
            Panel admin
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
        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Ventas de hoy", value: `$${salesToday}`, accent: "text-orange-500" },
            { label: "Comandas hoy", value: validToday.length, accent: "text-white" },
            { label: "Ticket promedio", value: `$${avgTicket}`, accent: "text-amber-400" },
            { label: "Cancelaciones hoy", value: cancelledToday.length, accent: "text-red-400" },
          ].map((k) => (
            <div key={k.label} className="bg-[#170f0a] border border-[#271911] rounded-3xl p-5">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block mb-1">
                {k.label}
              </span>
              <span className={`font-serif text-3xl font-black ${k.accent}`}>{k.value}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ventas por método de pago */}
          <section className="bg-[#170f0a] border border-[#271911] rounded-3xl p-6">
            <h2 className="font-serif text-lg font-black text-white mb-4"><Banknote className="mr-2 inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /> Ventas por método de pago</h2>
            <div className="space-y-3">
              {Object.entries(byPayment).length === 0 && (
                <p className="text-xs text-stone-500">Sin ventas hoy.</p>
              )}
              {Object.entries(byPayment)
                .sort((a, b) => b[1] - a[1])
                .map(([method, total]) => (
                  <div key={method} className="flex items-center justify-between">
                    <span className="text-sm text-stone-300">
                      {method === "mesa" ? "En mesa (se cobra en sitio)" : PAYMENT_LABELS[method] ?? method}
                    </span>
                    <span className="font-bold text-orange-500">${total}</span>
                  </div>
                ))}
            </div>
          </section>

          {/* Efectivo por repartidor */}
          <section className="bg-[#170f0a] border border-[#271911] rounded-3xl p-6">
            <h2 className="font-serif text-lg font-black text-white mb-4"><Motorbike className="mr-2 inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /> Efectivo por repartidor</h2>
            <div className="space-y-3">
              {Object.keys(cashByDriver).length === 0 && (
                <p className="text-xs text-stone-500">Sin entregas en efectivo hoy.</p>
              )}
              {Object.entries(cashByDriver)
                .sort((a, b) => b[1] - a[1])
                .map(([driver, cash]) => (
                  <div key={driver} className="flex items-center justify-between bg-[#120b07] border border-[#23150d] rounded-2xl px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-white">{driver}</p>
                      <p className="text-[11px] text-stone-500">{deliveriesByDriver[driver] ?? 0} entregas hoy</p>
                    </div>
                    <span className="font-black text-emerald-400">${cash}</span>
                  </div>
                ))}
            </div>
          </section>

          {/* Productos más vendidos */}
          <section className="bg-[#170f0a] border border-[#271911] rounded-3xl p-6">
            <h2 className="font-serif text-lg font-black text-white mb-4"><Trophy className="mr-2 inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /> Productos más vendidos hoy</h2>
            <div className="space-y-2.5">
              {topProducts.length === 0 && <p className="text-xs text-stone-500">Sin ventas hoy.</p>}
              {topProducts.map((p, i) => (
                <div key={p.name} className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                    i === 0 ? "bg-orange-600 text-white" : "bg-[#24170f] text-stone-400"
                  }`}>
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">{p.name}</p>
                    <p className="text-[11px] text-stone-500">{p.qty} piezas · ${p.revenue}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Cancelaciones */}
          <section className="bg-[#170f0a] border border-[#271911] rounded-3xl p-6">
            <h2 className="font-serif text-lg font-black text-white mb-4"><CircleX className="mr-2 inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /> Cancelaciones</h2>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {cancelled.length === 0 && <p className="text-xs text-stone-500">No hay cancelaciones registradas.</p>}
              {cancelled
                .slice()
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .slice(0, 20)
                .map((o) => (
                  <div key={o.id} className="bg-[#120b07] border border-[#23150d] rounded-2xl px-4 py-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">#{o.orderNumber}</span>
                      <span className="text-[11px] text-stone-500">
                        {new Date(o.createdAt).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="text-[11px] text-red-400 mt-1">Motivo: {o.cancelReason ?? "Sin motivo"}</p>
                    <p className="text-[11px] text-stone-500">Canceló: {o.cancelledBy ?? "Sistema"} · ${o.total}</p>
                  </div>
                ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
