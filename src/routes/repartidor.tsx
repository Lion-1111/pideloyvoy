import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react"; import { ArrowUpRight, Banknote, Motorbike, CircleCheck, CornerUpLeft, CreditCard, Landmark, Map, MapPin, NotebookPen, Phone } from "lucide-react";
import { useAuth } from "../hooks/use-auth";
import {
  type Order,
  getOrders,
  subscribeToOrders,
  updateOrderStatus,
  assignDriver,
  unassignDriver,
  updateDriverLocation,
} from "../lib/orders-store";

export const Route = createFileRoute("/repartidor")({
  component: RepartidorScreen,
});

function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

function RepartidorScreen() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [gpsActive, setGpsActive] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const watchRef = useRef<number | null>(null);

  useEffect(() => {
    setOrders(getOrders(user?.restaurantId));
    const unsub = subscribeToOrders((o) => setOrders(o));
    return () => {
      unsub();
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const myActive = orders.filter(
    (o) => o.type === "domicilio" && o.driverId === user?.id && o.status === "en_camino"
  );
  const myReady = orders.filter(
    (o) =>
      o.type === "domicilio" &&
      o.driverId === user?.id &&
      (o.status === "listo" || o.status === "en_preparacion" || o.status === "recibido")
  );
  const available = orders.filter(
    (o) => o.type === "domicilio" && !o.driverId && o.status === "listo"
  );

  // Corte del día: efectivo cobrado en entregas de hoy
  const todayDelivered = orders.filter(
    (o) =>
      o.driverId === user?.id &&
      o.status === "entregado" &&
      isToday(o.createdAt) &&
      o.deliveryInfo?.paymentMethod === "efectivo"
  );
  const cashCutoff = todayDelivered.reduce((s, o) => s + o.total, 0);
  const todayCount = orders.filter(
    (o) => o.driverId === user?.id && o.status === "entregado" && isToday(o.createdAt)
  ).length;

  const stopGps = () => {
    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    setGpsActive(null);
  };

  const handleSalio = (order: Order) => {
    if (!navigator.geolocation) {
      setGpsError("Tu navegador no soporta GPS");
      return;
    }
    setGpsError(null);
    updateOrderStatus(order.id, "en_camino");
    setOrders(getOrders());

    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => updateDriverLocation(order.id, pos.coords.latitude, pos.coords.longitude),
      () => setGpsError("No se pudo obtener tu ubicación GPS"),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    setGpsActive(order.id);
  };

  const handleEntregado = (order: Order) => {
    stopGps();
    updateOrderStatus(order.id, "entregado");
    setOrders(getOrders());
  };

  const handleTomar = (order: Order) => {
    if (user) {
      assignDriver(order.id, user.id, user.name);
      setOrders(getOrders());
    }
  };

  const handleDevolver = (order: Order) => {
    stopGps();
    unassignDriver(order.id);
    updateOrderStatus(order.id, "listo");
    setOrders(getOrders());
  };

  const mapsLink = (o: Order) =>
    o.deliveryInfo?.gpsLocation
      ? `https://www.google.com/maps?q=${o.deliveryInfo.gpsLocation.lat},${o.deliveryInfo.gpsLocation.lng}`
      : o.deliveryInfo?.calle
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${o.deliveryInfo.calle} ${o.deliveryInfo.numero ?? ""} ${o.deliveryInfo.colonia ?? ""}`
        )}`
      : "#";

  const OrderCard = ({ o, action }: { o: Order; action?: React.ReactNode }) => (
    <div className="bg-[#170f0a] border border-[#271911] rounded-3xl p-5 shadow-xl">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="font-serif text-xl font-black text-white">#{o.orderNumber}</span>
          <span className="text-[11px] text-stone-400 block">
            {new Date(o.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            {o.etaMinutes ? ` · ETA ${o.etaMinutes} min` : ""}
          </span>
        </div>
        <span className="text-lg font-black text-emerald-400">${o.total}</span>
      </div>

      {o.deliveryInfo && (
        <div className="bg-[#120b07] border border-[#23150d] rounded-2xl p-3 text-xs space-y-1 mb-3">
          <p className="text-white font-bold">{o.deliveryInfo.customerName}</p>
          <p className="text-stone-400"><Phone className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {o.deliveryInfo.phone}</p>
          {o.deliveryInfo.calle && (
            <p className="text-stone-400">
              <MapPin className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {o.deliveryInfo.calle} #{o.deliveryInfo.numero}
              {o.deliveryInfo.colonia ? `, ${o.deliveryInfo.colonia}` : ""}
            </p>
          )}
          {o.deliveryInfo.entreCalles && <p className="text-stone-500">Entre: {o.deliveryInfo.entreCalles}</p>}
          {o.deliveryInfo.referencias && <p className="text-stone-500 italic">Ref: {o.deliveryInfo.referencias}</p>}
          <p className="text-amber-400 font-bold pt-1 border-t border-[#2d1e15]">
            {o.deliveryInfo.paymentMethod === "efectivo"
              ? <><Banknote className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> COBRAR EFECTIVO: ${o.total}</>
              : o.deliveryInfo.paymentMethod === "tarjeta"
              ? <><CreditCard className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Tarjeta</>
              : <><Landmark className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Transferencia</>}
            {o.deliveryInfo.cashChangeFor ? ` · cambio de ${o.deliveryInfo.cashChangeFor}` : ""}
          </p>
        </div>
      )}

      <div className="space-y-1 mb-3">
        {o.items.map((it, i) => (
          <div key={i} className="flex justify-between text-xs">
            <span className="text-stone-300">{it.qty}× {it.name}</span>
            <span className="text-stone-500">${it.price * it.qty}</span>
          </div>
        ))}
      </div>

      {o.customerNotes && (
        <p className="text-[11px] text-amber-300/90 italic bg-amber-500/5 border border-amber-500/20 rounded-xl p-2 mb-3">
          <NotebookPen className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {o.customerNotes}
        </p>
      )}

      <div className="flex gap-2">
        <a
          href={mapsLink(o)}
          target="_blank"
          rel="noreferrer"
          className="flex-1 py-2.5 rounded-xl bg-[#1f4d2e] hover:bg-[#27613a] text-emerald-300 text-xs font-bold text-center transition-all"
        >
          <Map className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Abrir en Maps
        </a>
        {action}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0e0a07] text-white font-sans">
      {/* Header */}
      <header className="bg-[#18110b] border-b border-[#2d1e15] px-6 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div>
          <h1 className="font-serif text-2xl font-black"><Motorbike className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Repartidor</h1>
          <p className="text-xs text-stone-400">{user?.name} · Pedidos a domicilio</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-[#120c08] border border-[#2d1e15] px-4 py-2 rounded-xl text-center">
            <span className="text-[10px] text-stone-400 uppercase tracking-widest block font-bold">Mi corte hoy</span>
            <span className="font-mono text-lg font-bold text-emerald-400">${cashCutoff}</span>
            <span className="text-[10px] text-stone-500 block">{todayCount} entregas</span>
          </div>
          <Link
            to="/"
            target="_blank"
            className="px-4 py-2 rounded-xl border border-orange-500/40 text-orange-400 hover:bg-orange-500/10 text-xs font-bold"
          >
            Menú <ArrowUpRight className="ml-1 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" />
          </Link>
          <button
            onClick={logout}
            className="px-4 py-2 rounded-xl bg-[#22160e] text-stone-400 hover:text-white text-xs font-bold"
          >
            Salir
          </button>
        </div>
      </header>

      {gpsError && (
        <div className="bg-red-500/10 border-b border-red-500/30 text-red-300 text-xs px-6 py-2 text-center">
          {gpsError}
        </div>
      )}

      <main className="p-6 max-w-6xl mx-auto space-y-10">
        {/* En camino */}
        <section>
          <h2 className="font-serif text-xl font-black text-white mb-4 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse" />
            En camino ({myActive.length})
          </h2>
          {myActive.length === 0 ? (
            <p className="text-sm text-stone-500">No tienes entregas en camino.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myActive.map((o) => (
                <OrderCard
                  key={o.id}
                  o={o}
                  action={
                    <div className="flex-1 flex gap-2">
                      {gpsActive !== o.id && (
                        <button
                          onClick={() => handleSalio(o)}
                          className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider transition-all"
                        >
                          <Motorbike className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {o.driverLocation ? "GPS activo" : "Salí"}
                        </button>
                      )}
                      <button
                        onClick={() => handleEntregado(o)}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider transition-all"
                      >
                        <CircleCheck className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Entregado
                      </button>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* Mis pedidos por entregar */}
        <section>
          <h2 className="font-serif text-xl font-black text-white mb-4">Mis pedidos asignados ({myReady.length})</h2>
          {myReady.length === 0 ? (
            <p className="text-sm text-stone-500">Sin pedidos asignados pendientes.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myReady.map((o) => (
                <OrderCard
                  key={o.id}
                  o={o}
                  action={
                    <div className="flex-1 flex gap-2">
                      <button
                        onClick={() => handleSalio(o)}
                        className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-wider transition-all"
                      >
                        <Motorbike className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Salí
                      </button>
                      <button
                        onClick={() => handleDevolver(o)}
                        className="px-3 py-2.5 rounded-xl bg-[#22160e] text-stone-400 hover:text-white text-xs font-bold"
                        title="Devolver al pool"
                      >
                        <CornerUpLeft className="inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" />
                      </button>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* Disponibles */}
        <section>
          <h2 className="font-serif text-xl font-black text-white mb-4">Pedidos disponibles ({available.length})</h2>
          {available.length === 0 ? (
            <p className="text-sm text-stone-500">No hay domicilios listos por asignar.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {available.map((o) => (
                <OrderCard
                  key={o.id}
                  o={o}
                  action={
                    <button
                      onClick={() => handleTomar(o)}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider transition-all"
                    >
                      Tomar pedido
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
