import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react"; import { ArrowUpRight, Banknote, Bell, BellOff, Motorbike, ChefHat, CircleCheck, ClipboardList, Clock, Lightbulb, MapPin, Package, Phone, RefreshCw, Smartphone, Sparkles, Timer, TriangleAlert, UtensilsCrossed } from "lucide-react";
import {
  type Order,
  type OrderStatus,
  getOrders,
  updateOrderStatus,
  subscribeToOrders,
  createOrder,
  playKitchenChime,
} from "../lib/orders-store";

export const Route = createFileRoute("/cocina")({
  component: CocinaKDS,
});

function formatElapsedMinutes(isoString: string): { label: string; alertLevel: "normal" | "warning" | "danger" } {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));

  let alertLevel: "normal" | "warning" | "danger" = "normal";
  if (mins >= 15) alertLevel = "danger";
  else if (mins >= 8) alertLevel = "warning";

  if (mins === 0) return { label: "Justo ahora", alertLevel: "normal" };
  return { label: `Hace ${mins} min`, alertLevel };
}

function CocinaKDS() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"todos" | "pendientes" | "preparacion" | "listos">("todos");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState("");
  const [newOrderAlert, setNewOrderAlert] = useState<string | null>(null);

  useEffect(() => {
    // Initial orders
    setOrders(getOrders());

    // Live clock
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true })
      );
    };
    updateTime();
    const clockTimer = setInterval(updateTime, 1000);

    // Subscribe to real-time events from other tabs
    const unsubscribe = subscribeToOrders((newOrders, notifyKitchen) => {
      setOrders(newOrders);
      if (notifyKitchen) {
        if (soundEnabled) {
          playKitchenChime();
        }
        const newest = newOrders[0];
        if (newest) {
          setNewOrderAlert(`¡Nuevo pedido en ${newest.tableName}! #${newest.orderNumber}`);
          setTimeout(() => setNewOrderAlert(null), 4000);
        }
      }
    });

    return () => {
      clearInterval(clockTimer);
      unsubscribe();
    };
  }, [soundEnabled]);

  const handleStatusChange = (orderId: string, nextStatus: OrderStatus) => {
    updateOrderStatus(orderId, nextStatus);
    setOrders(getOrders());
  };

  const handleSimulateOrder = () => {
    const sampleItems = [
      [
        { id: "burrito-patron", name: "Burrito El Patrón", price: 110, qty: 2 },
        { id: "tacos-pastor", name: "Tacos al Pastor", price: 70, qty: 1 },
      ],
      [
        { id: "torta-cubana", name: "Torta Cubana", price: 120, qty: 1 },
        { id: "burrito-bistec", name: "Burrito de Bistec", price: 105, qty: 1 },
      ],
      [
        { id: "tacos-birria", name: "Quesabirrias", price: 85, qty: 3 },
      ],
    ];
    const tables = ["k3x9", "m2a1", "b4c8", "t7p2"];
    const randomItems = sampleItems[Math.floor(Math.random() * sampleItems.length)];
    const randomToken = tables[Math.floor(Math.random() * tables.length)];

    createOrder(randomToken, randomItems, "Sin cebolla en un taco");
  };

  // Filter orders (las canceladas no aparecen en cocina)
  const filteredOrders = orders.filter((o) => {
    if (o.status === "cancelado") return false;
    if (filter === "pendientes") return o.status === "recibido";
    if (filter === "preparacion") return o.status === "en_preparacion";
    if (filter === "listos") return o.status === "listo";
    return o.status !== "entregado"; // "todos" shows active (not yet delivered)
  });

  const countPendientes = orders.filter((o) => o.status === "recibido").length;
  const countPrep = orders.filter((o) => o.status === "en_preparacion").length;
  const countListos = orders.filter((o) => o.status === "listo").length;

  return (
    <div className="min-h-screen bg-[#0e0a07] text-white font-sans flex flex-col">
      {/* ── TOP KDS HEADER ────────────────────────────────────────── */}
      <header className="bg-[#18110b] border-b border-[#2d1e15] px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 shadow-lg">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-2xl font-black tracking-tight text-white">
                COCINA · KDS EN VIVO
              </h1>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                En Línea
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-0.5">
              Tacos El Patrón · Sistema de Visualización de Comandas
            </p>
          </div>
        </div>

        {/* Clock & Controls */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="bg-[#120c08] border border-[#2d1e15] px-4 py-2 rounded-xl text-center">
            <span className="text-[10px] text-stone-400 uppercase tracking-widest block font-bold">
              Hora local
            </span>
            <span className="font-mono text-lg font-bold text-orange-400">{currentTime}</span>
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              soundEnabled
                ? "bg-stone-800/80 border-stone-700 text-stone-200 hover:bg-stone-700"
                : "bg-red-500/20 border-red-500/40 text-red-300"
            }`}
            title="Activar/desactivar timbre de comandas"
          >
            {soundEnabled ? "Timbre activo" : "Timbre silenciado"}
          </button>

          <button
            onClick={handleSimulateOrder}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold shadow-md hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>+</span> Simular pedido entrante
          </button>

          <Link
            to="/"
            target="_blank"
            className="px-4 py-2 rounded-xl border border-orange-500/40 text-orange-400 hover:bg-orange-500/10 text-xs font-bold transition-all flex items-center gap-2"
          >
            <Smartphone className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Abrir Menú Cliente <ArrowUpRight className="ml-1 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* ── BANNER ALERT (WHEN NEW ORDER COMES) ────────────────────── */}
      {newOrderAlert && (
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white px-6 py-3 font-bold text-center text-sm shadow-xl flex items-center justify-center gap-2 animate-bounce">
          {newOrderAlert}
        </div>
      )}

      {/* ── SUBHEADER: FILTER TABS ─────────────────────────────────── */}
      <div className="bg-[#130d08] border-b border-[#2d1e15] px-6 py-3 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter("todos")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filter === "todos"
                ? "bg-stone-200 text-black shadow"
                : "bg-[#1f150e] text-stone-400 hover:text-white"
            }`}
          >
            Activos ({countPendientes + countPrep + countListos})
          </button>

          <button
            onClick={() => setFilter("pendientes")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              filter === "pendientes"
                ? "bg-amber-500 text-black shadow"
                : "bg-[#1f150e] text-stone-400 hover:text-white"
            }`}
          >
            Pendientes
            {countPendientes > 0 && (
              <span className="bg-amber-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-black">
                {countPendientes}
              </span>
            )}
          </button>

          <button
            onClick={() => setFilter("preparacion")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              filter === "preparacion"
                ? "bg-blue-500 text-white shadow"
                : "bg-[#1f150e] text-stone-400 hover:text-white"
            }`}
          >
            En Preparación
            {countPrep > 0 && (
              <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-black">
                {countPrep}
              </span>
            )}
          </button>

          <button
            onClick={() => setFilter("listos")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              filter === "listos"
                ? "bg-emerald-500 text-black shadow"
                : "bg-[#1f150e] text-stone-400 hover:text-white"
            }`}
          >
            Listos para servir
            {countListos > 0 && (
              <span className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-black">
                {countListos}
              </span>
            )}
          </button>
        </div>

        <div className="text-xs text-stone-500">
          <Lightbulb className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Los pedidos se sincronizan en vivo entre pestañas automáticamente.
        </div>
      </div>

      {/* ── KITCHEN TICKETS GRID ──────────────────────────────────── */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-96 text-center text-stone-500 gap-4">
            <span className="text-6xl"><Sparkles className="inline-block h-[1em] w-[1em]" aria-hidden="true" /></span>
            <div>
              <p className="font-serif text-2xl text-white font-bold">¡Cocina al día!</p>
              <p className="text-sm text-stone-400 mt-1">
                No hay órdenes pendientes en este momento.
              </p>
            </div>
            <button
              onClick={handleSimulateOrder}
              className="mt-2 px-5 py-2.5 rounded-xl bg-orange-600 text-white text-xs font-bold shadow hover:bg-orange-500 transition-all cursor-pointer"
            >
              Simular pedido para probar
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-start">
            {filteredOrders.map((ord) => {
              const elapsed = formatElapsedMinutes(ord.createdAt);

              // Status styles
              let borderClass = "border-[#2b1c12]";
              let statusPill = (
                <span className="bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[11px] px-2.5 py-1 rounded-full font-bold">
                  Recibido
                </span>
              );

              if (ord.status === "en_preparacion") {
                borderClass = "border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.15)]";
                statusPill = (
                  <span className="bg-blue-500/20 text-blue-400 border border-blue-500/40 text-[11px] px-2.5 py-1 rounded-full font-bold">
                    En Preparación
                  </span>
                );
              } else if (ord.status === "listo") {
                borderClass = "border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.15)]";
                statusPill = (
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[11px] px-2.5 py-1 rounded-full font-bold">
                    Listo para servir
                  </span>
                );
              } else if (ord.status === "en_camino") {
                borderClass = "border-purple-500/50";
                statusPill = (
                  <span className="bg-purple-500/20 text-purple-400 border border-purple-500/40 text-[11px] px-2.5 py-1 rounded-full font-bold">
                    <Motorbike className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> En camino
                  </span>
                );
              }

              return (
                <div
                  key={ord.id}
                  className={`bg-[#170f0a] rounded-3xl border ${borderClass} overflow-hidden shadow-2xl flex flex-col transition-all duration-300 hover:shadow-orange-900/20`}
                >
                  {/* Ticket Header */}
                  <div className="bg-[#1f150e] px-5 py-3.5 border-b border-[#2d1e15] flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-xl font-black text-white">
                          {ord.tableName}
                        </span>
                        <span className="text-xs text-stone-400">({ord.zone})</span>
                        {ord.type === "domicilio" && (
                          <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/30 font-bold">Domicilio</span>
                        )}
                        {ord.type === "llevar" && (
                          <span className="bg-amber-500/20 text-amber-400 text-[10px] px-2 py-0.5 rounded-full border border-amber-500/30 font-bold">Llevar</span>
                        )}
                      </div>
                      <span className="text-[11px] text-stone-400 font-mono">
                        Comanda #{ord.orderNumber}
                      </span>
                    </div>

                    <div className="text-right">
                      {statusPill}
                      <span
                        className={`text-[10px] block mt-1 font-bold ${
                          elapsed.alertLevel === "danger"
                            ? "text-red-400 animate-pulse font-black"
                            : elapsed.alertLevel === "warning"
                            ? "text-amber-400"
                            : "text-stone-400"
                        }`}
                      >
                        <Timer className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {elapsed.label}
                      </span>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="p-5 flex-1 space-y-3">
                    <div className="space-y-2.5">
                      {ord.items.map((it, idx) => (
                        <div
                          key={idx}
                          className="flex items-baseline justify-between border-b border-[#251810] pb-2 last:border-none"
                        >
                          <div className="flex items-baseline gap-2">
                            <span className="text-orange-500 font-black text-lg tabular-nums">
                              {it.qty}×
                            </span>
                            <span className="font-bold text-white text-base leading-snug">
                              {it.name}
                            </span>
                          </div>
                          <span className="text-xs text-stone-500 tabular-nums">
                            ${it.price * it.qty}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Domicilio Delivery Info */}
                    {ord.type === "domicilio" && ord.deliveryInfo && (
                      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-xl p-2.5 mt-3">
                        <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block mb-1">
                          ENTREGA A DOMICILIO
                        </span>
                        <p className="text-xs text-white font-semibold">{ord.deliveryInfo.customerName}</p>
                        <p className="text-xs text-stone-300"><Phone className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {ord.deliveryInfo.phone}</p>
                        {ord.deliveryInfo.calle && (
                          <p className="text-xs text-stone-300">
                            <MapPin className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {ord.deliveryInfo.calle} #{ord.deliveryInfo.numero}{ord.deliveryInfo.colonia ? `, Col. ${ord.deliveryInfo.colonia}` : ""}
                          </p>
                        )}
                        {ord.deliveryInfo.entreCalles && (
                          <p className="text-xs text-stone-400">Entre: {ord.deliveryInfo.entreCalles}</p>
                        )}
                        {ord.deliveryInfo.referencias && (
                          <p className="text-xs text-stone-400 italic">Ref: {ord.deliveryInfo.referencias}</p>
                        )}
                        {ord.deliveryInfo.gpsLocation && (
                          <a
                            href={`https://www.google.com/maps?q=${ord.deliveryInfo.gpsLocation.lat},${ord.deliveryInfo.gpsLocation.lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-emerald-400 underline flex items-center gap-1 mt-1"
                          >
                            <MapPin className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Ver en mapa GPS
                          </a>
                        )}
                        <p className="text-xs text-amber-400 font-bold mt-1">
                          <Banknote className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {ord.deliveryInfo.paymentMethod === "efectivo" ? "Paga en efectivo" : ord.deliveryInfo.paymentMethod === "tarjeta" ? "Paga con tarjeta" : "Pago por transferencia"}
                          {ord.deliveryInfo.cashChangeFor ? ` · cambio de ${ord.deliveryInfo.cashChangeFor}` : ""}
                        </p>
                        {ord.driverName && (
                          <p className="text-xs text-purple-400 font-bold mt-1"><Motorbike className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Repartidor: {ord.driverName}</p>
                        )}
                      </div>
                    )}

                    {/* Customer Notes */}
                    {ord.customerNotes && (
                      <div className="bg-[#241710] border border-amber-600/30 rounded-xl p-2.5 mt-3">
                        <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wider block mb-0.5">
                          Nota del cliente:
                        </span>
                        <p className="text-xs text-stone-200 italic font-medium">
                          "{ord.customerNotes}"
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Ticket Footer & Actions */}
                  <div className="bg-[#120c08] p-4 border-t border-[#26170e] space-y-2">
                    <div className="flex items-center justify-between text-xs text-stone-400 mb-1">
                      <span>Total: ${ord.total}</span>
                      <span className="text-[10px]">
                        {new Date(ord.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>

                    {ord.status === "recibido" && (
                      <button
                        onClick={() => handleStatusChange(ord.id, "en_preparacion")}
                        className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        Empezar preparación
                      </button>
                    )}

                    {ord.status === "en_preparacion" && (
                      <button
                        onClick={() => handleStatusChange(ord.id, "listo")}
                        className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        Marcar LISTO para servir
                      </button>
                    )}

                    {ord.status === "listo" && ord.type !== "domicilio" && (
                      <button
                        onClick={() => handleStatusChange(ord.id, "entregado")}
                        className="w-full py-3 rounded-xl bg-stone-700 hover:bg-stone-600 text-white font-bold text-xs uppercase tracking-wider shadow transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        Marcar ENTREGADO a la mesa
                      </button>
                    )}

                    {ord.status === "listo" && ord.type === "domicilio" && (
                      <div className="w-full py-3 rounded-xl bg-purple-900/30 border border-purple-500/30 text-purple-300 font-bold text-xs uppercase tracking-wider text-center">
                        <Motorbike className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Esperando repartidor
                        {ord.driverName ? ` · ${ord.driverName}` : ""}
                      </div>
                    )}

                    {ord.status === "en_camino" && (
                      <div className="w-full py-3 rounded-xl bg-purple-900/30 border border-purple-500/30 text-purple-300 font-bold text-xs uppercase tracking-wider text-center">
                        <Motorbike className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {ord.driverName ?? "Repartidor"} va en camino
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

