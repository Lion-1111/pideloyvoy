import { useState } from "react";
import { resolveTableInfo } from "../lib/orders-store";

export type CartItem = {
  id: string;
  name: string;
  price: number;
  img: string;
  qty: number;
};

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  tableToken: string;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onDelete: (id: string) => void;
  onCheckout: (notes: string) => void;
};

export function CartDrawer({
  open,
  onClose,
  items,
  tableToken,
  onAdd,
  onRemove,
  onDelete,
  onCheckout,
}: CartDrawerProps) {
  const [notes, setNotes] = useState("");
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const table = resolveTableInfo(tableToken);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 bottom-0 z-[80] w-full max-w-[420px] bg-[#140e09] text-white border-l border-[#2c1c13] flex flex-col shadow-2xl transition-transform duration-400 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#2c1c13]">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif text-xl font-bold text-white">Tu Pedido</span>
              <span className="bg-orange-600/30 text-orange-400 border border-orange-500/40 text-xs font-bold px-2.5 py-0.5 rounded-full">
                📍 {table.tableName}
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-0.5">Zona {table.zone} · Tacos El Patrón</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-[#25170f] text-stone-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Cerrar carrito"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-16">
              <div className="w-20 h-20 rounded-full bg-[#1e130c] flex items-center justify-center text-3xl">
                🌮
              </div>
              <div>
                <p className="font-serif text-xl text-white font-bold">Tu carrito está vacío</p>
                <p className="text-stone-400 text-sm mt-1">Selecciona tus platillos favoritos del menú</p>
              </div>
            </div>
          ) : (
            <>
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3.5 bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-3"
                >
                  <img
                    src={item.img}
                    alt={item.name}
                    className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-white text-sm leading-tight truncate">{item.name}</p>
                    <p className="text-orange-500 font-bold text-base mt-0.5">${item.price}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => onRemove(item.id)}
                      className="w-7 h-7 rounded-full border border-[#3b271b] bg-[#22150e] text-stone-300 hover:border-orange-500 hover:text-orange-500 flex items-center justify-center transition-colors cursor-pointer"
                      title="Disminuir cantidad"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                      </svg>
                    </button>
                    <span className="font-bold text-white text-sm w-5 text-center">{item.qty}</span>
                    <button
                      onClick={() => onAdd(item.id)}
                      className="w-7 h-7 rounded-full bg-orange-600 text-white flex items-center justify-center hover:bg-orange-500 transition-colors cursor-pointer"
                      title="Aumentar cantidad"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                    <button
                      onClick={() => onDelete(item.id)}
                      className="w-7 h-7 rounded-full hover:bg-red-500/20 text-stone-500 hover:text-red-400 flex items-center justify-center ml-1 transition-colors cursor-pointer"
                      title="Eliminar platillo"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}

              {/* Notes for Kitchen */}
              <div className="bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-3.5 mt-2">
                <label className="text-xs font-bold text-stone-300 block mb-1.5">
                  📝 Nota para cocina (opcional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej: Sin cebolla en los tacos, salsa verde aparte..."
                  rows={2}
                  className="w-full bg-[#130d08] border border-[#2d1e15] rounded-xl p-2.5 text-xs text-white placeholder-stone-500 outline-none focus:border-orange-500 resize-none"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer with totals & action */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#2c1c13] space-y-4 bg-[#110b07]">
            <div className="flex items-center justify-between">
              <span className="text-stone-400 text-sm">
                {count} {count === 1 ? "platillo" : "platillos"}
              </span>
              <div className="text-right">
                <p className="text-xs text-stone-400 uppercase tracking-wider">Total</p>
                <p className="font-serif text-3xl font-black text-orange-500">${total}</p>
              </div>
            </div>

            <button
              onClick={() => onCheckout(notes)}
              className="w-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white py-4 rounded-xl font-bold text-sm flex flex-col items-center justify-center gap-0.5 shadow-xl hover:scale-[1.01] active:scale-[0.98] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span>🚀</span> Enviar pedido a cocina & WhatsApp
              </div>
              <span className="text-[10px] opacity-80 font-normal">
                1) Entra en KDS de cocina · 2) Abre confirmación
              </span>
            </button>

            <button
              onClick={() => {
                items.forEach((i) => onDelete(i.id));
              }}
              className="w-full py-1 text-xs text-stone-500 hover:text-orange-500 transition-colors cursor-pointer"
            >
              Vaciar carrito
            </button>
          </div>
        )}
      </div>
    </>
  );
}
