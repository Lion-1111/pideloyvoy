import { useState } from "react";
import { type ExtraOption } from "../lib/admin-store";

type ItemExtrasModalProps = {
  open: boolean;
  onClose: () => void;
  itemName: string;
  itemPrice: number;
  extras: ExtraOption[];
  onConfirm: (selectedExtras: { extraId: string; name: string; priceMod?: number }[]) => void;
};

export function ItemExtrasModal({
  open,
  onClose,
  itemName,
  itemPrice,
  extras,
  onConfirm,
}: ItemExtrasModalProps) {
  const [selectedExtras, setSelectedExtras] = useState<Record<string, boolean>>({});
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  if (!open) return null;

  const sizeExtras = extras.filter((e) => e.type === "size");
  const termExtras = extras.filter((e) => e.type === "term");
  const removeExtras = extras.filter((e) => e.type === "remove");
  const addExtras = extras.filter((e) => e.type === "add");

  const toggleExtra = (extraId: string) => {
    setSelectedExtras((prev) => ({ ...prev, [extraId]: !prev[extraId] }));
  };

  const handleConfirm = () => {
    const confirmed: { extraId: string; name: string; priceMod?: number }[] = [];

    // Size (single selection)
    if (selectedSize) {
      const extra = sizeExtras.find((e) => e.id === selectedSize);
      if (extra) {
        confirmed.push({ extraId: extra.id, name: extra.name, priceMod: extra.priceMod });
      }
    }

    // Term (single selection if exists)
    const selectedTerm = Object.keys(selectedExtras).find((id) => termExtras.some((e) => e.id === id));
    if (selectedTerm) {
      const extra = termExtras.find((e) => e.id === selectedTerm);
      if (extra) {
        confirmed.push({ extraId: extra.id, name: extra.name, priceMod: extra.priceMod });
      }
    }

    // Remove (multiple)
    removeExtras.forEach((extra) => {
      if (selectedExtras[extra.id]) {
        confirmed.push({ extraId: extra.id, name: extra.name, priceMod: extra.priceMod });
      }
    });

    // Add (multiple)
    addExtras.forEach((extra) => {
      if (selectedExtras[extra.id]) {
        confirmed.push({ extraId: extra.id, name: extra.name, priceMod: extra.priceMod });
      }
    });

    onConfirm(confirmed);
    onClose();
    setSelectedExtras({});
    setSelectedSize(null);
  };

  const calculateTotal = () => {
    let total = itemPrice;
    if (selectedSize) {
      const extra = sizeExtras.find((e) => e.id === selectedSize);
      if (extra && extra.priceMod) total += extra.priceMod;
    }
    Object.keys(selectedExtras).forEach((id) => {
      const extra = extras.find((e) => e.id === id);
      if (extra && extra.priceMod && selectedExtras[id]) total += extra.priceMod;
    });
    return total;
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-[#160f0a] rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-[#271911] shadow-2xl">
        {/* Header */}
        <div className="p-6 border-b border-[#271911]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">Personalizar {itemName}</h3>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#271911] text-stone-400 hover:text-white hover:bg-orange-600 transition-colors flex items-center justify-center"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-stone-400 text-sm">Precio base</span>
            <span className="text-white font-bold">${itemPrice}</span>
          </div>
        </div>

        {/* Size Selection */}
        {sizeExtras.length > 0 && (
          <div className="p-6 border-b border-[#271911]">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-500 mb-3">Tamaño</p>
            <div className="grid grid-cols-3 gap-3">
              {sizeExtras.map((extra) => (
                <button
                  key={extra.id}
                  onClick={() => setSelectedSize(extra.id)}
                  className={`py-3 px-4 rounded-xl text-sm font-bold transition-all ${
                    selectedSize === extra.id
                      ? "bg-orange-600 text-white border-2 border-orange-500"
                      : "bg-[#18110b] text-stone-300 border-2 border-[#2b1c13] hover:border-orange-500/50"
                  }`}
                >
                  {extra.name}
                  {extra.priceMod !== undefined && (
                    <span className="block text-xs mt-1 opacity-75">
                      {extra.priceMod > 0 ? `+$${extra.priceMod}` : extra.priceMod < 0 ? `-$${Math.abs(extra.priceMod)}` : ""}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Term Selection */}
        {termExtras.length > 0 && (
          <div className="p-6 border-b border-[#271911]">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-500 mb-3">Término de la carne</p>
            <div className="grid grid-cols-3 gap-3">
              {termExtras.map((extra) => (
                <button
                  key={extra.id}
                  onClick={() => {
                    setSelectedExtras((prev) => {
                      const newState = { ...prev };
                      termExtras.forEach((e) => delete newState[e.id]);
                      newState[extra.id] = true;
                      return newState;
                    });
                  }}
                  className={`py-3 px-4 rounded-xl text-sm font-bold transition-all ${
                    selectedExtras[extra.id]
                      ? "bg-orange-600 text-white border-2 border-orange-500"
                      : "bg-[#18110b] text-stone-300 border-2 border-[#2b1c13] hover:border-orange-500/50"
                  }`}
                >
                  {extra.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Remove Selection */}
        {removeExtras.length > 0 && (
          <div className="p-6 border-b border-[#271911]">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-500 mb-3">Sin (quitar ingredientes)</p>
            <div className="space-y-2">
              {removeExtras.map((extra) => (
                <label
                  key={extra.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#18110b] border border-[#2b1c13] cursor-pointer hover:border-orange-500/50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selectedExtras[extra.id] || false}
                    onChange={() => toggleExtra(extra.id)}
                    className="w-5 h-5 rounded border-[#2b1c13] bg-[#0d0805] text-orange-600 focus:ring-orange-500 focus:ring-offset-0"
                  />
                  <span className="text-stone-300 text-sm">{extra.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Add Selection */}
        {addExtras.length > 0 && (
          <div className="p-6 border-b border-[#271911]">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-500 mb-3">Extras (agregar)</p>
            <div className="space-y-2">
              {addExtras.map((extra) => (
                <label
                  key={extra.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#18110b] border border-[#2b1c13] cursor-pointer hover:border-orange-500/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedExtras[extra.id] || false}
                      onChange={() => toggleExtra(extra.id)}
                      className="w-5 h-5 rounded border-[#2b1c13] bg-[#0d0805] text-orange-600 focus:ring-orange-500 focus:ring-offset-0"
                    />
                    <span className="text-stone-300 text-sm">{extra.name}</span>
                  </div>
                  {extra.priceMod !== undefined && extra.priceMod > 0 && (
                    <span className="text-orange-500 font-bold text-sm">+${extra.priceMod}</span>
                  )}
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-6 bg-[#0d0805] rounded-b-3xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-stone-400 text-sm">Total del platillo</span>
            <span className="text-2xl font-extrabold text-orange-500">${calculateTotal()}</span>
          </div>
          <button
            onClick={handleConfirm}
            className="w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-orange-500 via-orange-600 to-amber-700 hover:from-orange-400 hover:to-amber-500 shadow-[0_4px_16px_rgba(234,88,12,0.35)] hover:shadow-[0_6px_24px_rgba(234,88,12,0.55)] transition-all"
          >
            Agregar al carrito
          </button>
        </div>
      </div>
    </div>
  );
}
