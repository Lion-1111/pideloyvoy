import { type Order } from "../lib/orders-store"; import { Motorbike, CircleX } from "lucide-react";

type OrderTrackingModalProps = {
  order: Order | null;
  onClose: () => void;
};

const BASE_ORDER_STEPS = [
  { key: "recibido", label: "Pedido recibido", desc: "Guardado en el sistema" },
  { key: "en_preparacion", label: "En preparación", desc: "Cocina está preparando tus platillos..." },
  { key: "listo", label: "Listo", desc: "Tu pedido está empacado y listo" },
];

const DELIVERY_STEPS = [
  { key: "en_camino", label: "En camino", desc: "El repartidor va en camino a tu domicilio" },
  { key: "entregado", label: "Entregado", desc: "¡Buen provecho! Disfruta tu pedido" },
];

const PICKUP_STEPS = [
  { key: "entregado", label: "Entregado", desc: "¡Buen provecho! Disfruta tu pedido" },
];

export function OrderTrackingModal({ order, onClose }: OrderTrackingModalProps) {
  if (!order) return null;

  const ORDER_STEPS =
    order.type === "domicilio"
      ? [...BASE_ORDER_STEPS, ...DELIVERY_STEPS]
      : order.type === "llevar"
      ? [...BASE_ORDER_STEPS, ...PICKUP_STEPS]
      : [
          ...BASE_ORDER_STEPS,
          { key: "entregado", label: "Entregado", desc: "¡Buen provecho! Mesa atendida" },
        ];

  const currentIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);

  if (order.status === "cancelado") {
    return (
      <>
        <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md" onClick={onClose} />
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] w-[92%] max-w-[440px] bg-[#160f0a] border border-red-900/50 rounded-3xl shadow-2xl p-6 text-white">
          <div className="text-center py-6">
            <div className="text-5xl mb-3"><CircleX className="mx-auto h-[1em] w-[1em] text-red-500" aria-hidden="true" /></div>
            <h3 className="font-serif text-2xl font-black text-red-400">Pedido cancelado</h3>
            <p className="text-sm text-stone-400 mt-2">
              Tu pedido #{order.orderNumber} fue cancelado
              {order.cancelReason ? `: ${order.cancelReason}` : "."}
            </p>
            <button
              onClick={onClose}
              className="mt-6 w-full py-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-bold text-sm cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] w-[92%] max-w-[440px] bg-[#160f0a] border border-[#2d1e15] rounded-3xl shadow-2xl p-6 text-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#2d1e15]">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif text-2xl font-bold text-white">Estado de tu orden</span>
              <span className="bg-orange-600/30 text-orange-400 border border-orange-500/40 text-xs px-2.5 py-0.5 rounded-full font-bold">
                #{order.orderNumber}
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-0.5">
              {order.tableName} · Zona {order.zone}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#22160e] text-stone-400 hover:text-white flex items-center justify-center cursor-pointer text-sm"
            aria-label="Cerrar modal"
          >
            &times;
          </button>
        </div>

        {/* Real-time Stepper */}
        <div className="py-6 space-y-4">
          {ORDER_STEPS.map((st, i) => {
            const isDone = i <= currentIdx;
            const isCurrent = i === currentIdx;

            return (
              <div key={st.key} className="flex items-start gap-3.5">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                      isDone
                        ? isCurrent
                          ? "bg-orange-500 text-white shadow-[0_0_16px_rgba(234,88,12,0.8)] scale-110"
                          : "bg-emerald-600 text-white"
                        : "bg-[#251810] text-stone-600 border border-[#352216]"
                    }`}
                  >
                    {isDone && !isCurrent ? "✓" : i + 1}
                  </div>
                  {i < ORDER_STEPS.length - 1 && (
                    <div
                      className={`w-0.5 h-8 my-1 transition-all ${
                        i < currentIdx ? "bg-emerald-600" : "bg-[#281b12]"
                      }`}
                    />
                  )}
                </div>

                <div className="pt-1">
                  <h4
                    className={`font-bold text-sm leading-none ${
                      isCurrent
                        ? "text-orange-400 font-extrabold"
                        : isDone
                        ? "text-white"
                        : "text-stone-500"
                    }`}
                  >
                    {st.label}
                  </h4>
                  <p className="text-xs text-stone-400 mt-1 leading-snug">
                    {st.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Repartidor en camino */}
        {order.status === "en_camino" && order.driverName && (
          <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-2xl p-3.5 mb-4 flex items-center gap-3">
            <span className="text-2xl"><Motorbike className="inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /></span>
            <div>
              <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Repartidor en camino
              </p>
              <p className="text-sm text-white font-semibold">{order.driverName}</p>
              {order.driverLocation && (
                <a
                  href={`https://www.google.com/maps?q=${order.driverLocation.lat},${order.driverLocation.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-emerald-400 underline"
                >
                  Ver ubicación en Maps
                </a>
              )}
            </div>
          </div>
        )}

        {/* Order Items summary */}
        <div className="bg-[#1c120b] border border-[#2d1e15] rounded-2xl p-4 mt-2">
          <div className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2.5">
            Platillos ordenados:
          </div>
          <div className="space-y-1.5 text-xs text-stone-300">
            {order.items.map((it, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{it.qty}× {it.name}</span>
                <span className="font-bold text-stone-400">${it.price * it.qty}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#2e1d13] mt-3 pt-2.5 flex justify-between font-bold text-sm">
            <span>Total comanda:</span>
            <span className="text-orange-500 font-black">${order.total}</span>
          </div>
        </div>

        {/* Action */}
        <button
          onClick={onClose}
          className="w-full mt-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm tracking-wide transition-all cursor-pointer shadow-md"
        >
          Agregar más platillos a mi mesa
        </button>
      </div>
    </>
  );
}

