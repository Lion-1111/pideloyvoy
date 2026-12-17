import { useState } from "react"; import { CircleCheck, MapPin, NotebookPen, UtensilsCrossed } from "lucide-react";
import { resolveTableInfo, type DeliveryInfo } from "../lib/orders-store";
import { getAdminConfig, type ExtraOption } from "../lib/admin-store";

export type CartItem = {
  id: string;
  name: string;
  price: number;
  img: string;
  qty: number;
  selectedExtras?: { extraId: string; name: string; priceMod?: number }[];
};

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  tableToken: string;
  onAdd: (item: CartItem) => void;
  onRemove: (item: CartItem) => void;
  onDelete: (item: CartItem) => void;
  onCheckout: (
    notes: string,
    deliveryInfo?: DeliveryInfo,
    orderType?: "mesa" | "llevar" | "domicilio"
  ) => void;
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
  const [orderType, setOrderType] = useState<"mesa" | "domicilio" | "llevar">("mesa");
  const [notes, setNotes] = useState("");

  // Delivery Form fields (Matching reference screenshot from maspedidos.menu)
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [colonia, setColonia] = useState("");
  const [calle, setCalle] = useState("");
  const [numero, setNumero] = useState("");
  const [entreCalles, setEntreCalles] = useState("");
  const [referencias, setReferencias] = useState("");
  const [gpsLocation, setGpsLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [deliveryZone, setDeliveryZone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"efectivo" | "transferencia" | "tarjeta">("efectivo");
  const [cashChangeFor, setCashChangeFor] = useState("");

  const config = getAdminConfig();
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const table = resolveTableInfo(tableToken);

  const zones = config.deliveryZones ?? [];
  const selectedZone = zones.find((z) => z.name === deliveryZone);
  const deliveryFee =
    orderType === "domicilio"
      ? (selectedZone?.fee ?? config.deliveryFee ?? 25)
      : 0;
  const total = subtotal + deliveryFee;

  // Handle Share Location via GPS Geolocation
  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      setGpsError("La geolocalización no es soportada por tu navegador");
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGpsLoading(false);
      },
      () => {
        setGpsError("No se pudo obtener la ubicación. Por favor escribe tu dirección.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSendOrder = () => {
    if (items.length === 0) return;

    if (orderType === "domicilio") {
      if (!phone.trim()) {
        alert("Por favor ingresa tu número telefónico para coordinar la entrega.");
        return;
      }
      if (!calle.trim() || !numero.trim()) {
        alert("Por favor ingresa tu calle y número exterior.");
        return;
      }

      const deliveryInfo: DeliveryInfo = {
        customerName: customerName.trim() || "Cliente a Domicilio",
        phone: phone.trim(),
        colonia: colonia.trim(),
        calle: calle.trim(),
        numero: numero.trim(),
        entreCalles: entreCalles.trim(),
        referencias: referencias.trim(),
        gpsLocation: gpsLocation || undefined,
        paymentMethod,
        cashChangeFor: paymentMethod === "efectivo" ? cashChangeFor.trim() : undefined,
        deliveryZone: deliveryZone || undefined,
      };

      onCheckout(notes, deliveryInfo, "domicilio");
    } else if (orderType === "llevar") {
      const deliveryInfo: DeliveryInfo = {
        customerName: customerName.trim() || "Para Llevar",
        phone: phone.trim(),
        paymentMethod,
      };
      onCheckout(notes, deliveryInfo, "llevar");
    } else {
      onCheckout(notes, undefined, "mesa");
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 bottom-0 z-[80] w-full max-w-[460px] bg-[#140e09] text-white border-l border-[#2c1c13] flex flex-col shadow-2xl transition-transform duration-400 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2c1c13] bg-[#18100a]">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif text-xl font-bold text-white">Tu Pedido</span>
              {orderType === "mesa" ? (
                <span className="bg-orange-600/30 text-orange-400 border border-orange-500/40 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  <MapPin className="mr-1 inline-block h-[1.1em] w-[1.1em] shrink-0 align-[-0.15em]" aria-hidden="true" /> {table.tableName} ({table.zone})
                </span>
              ) : orderType === "domicilio" ? (
                <span className="bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  A Domicilio
                </span>
              ) : (
                <span className="bg-amber-600/30 text-amber-400 border border-amber-500/40 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  Para Llevar
                </span>
              )}
            </div>
            <p className="text-xs text-stone-400 mt-0.5">{config.name} · Servicio en vivo</p>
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

        {/* Order Type Tabs */}
        <div className="px-6 py-3 border-b border-[#25170f] bg-[#110b07] flex items-center gap-2">
          <button
            onClick={() => setOrderType("mesa")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              orderType === "mesa"
                ? "bg-orange-600 text-white shadow-md border border-orange-500/50"
                : "bg-[#1d130c] text-stone-400 hover:text-white border border-[#2b1b11]"
            }`}
          >
            En Mesa (QR)
          </button>
          <button
            onClick={() => setOrderType("domicilio")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              orderType === "domicilio"
                ? "bg-emerald-600 text-white shadow-md border border-emerald-500/50"
                : "bg-[#1d130c] text-stone-400 hover:text-white border border-[#2b1b11]"
            }`}
          >
            A Domicilio
          </button>
          <button
            onClick={() => setOrderType("llevar")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              orderType === "llevar"
                ? "bg-amber-600 text-white shadow-md border border-amber-500/50"
                : "bg-[#1d130c] text-stone-400 hover:text-white border border-[#2b1b11]"
            }`}
          >
            Para Llevar
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-16">
              <div className="w-20 h-20 rounded-full bg-[#1e130c] flex items-center justify-center text-3xl">
                <UtensilsCrossed className="h-[1em] w-[1em]" aria-hidden="true" />
              </div>
              <div>
                <p className="font-serif text-xl text-white font-bold">Tu carrito está vacío</p>
                <p className="text-stone-400 text-sm mt-1">Selecciona tus platillos favoritos del menú</p>
              </div>
            </div>
          ) : (
            <>
              {/* Dish Items List */}
              <div className="space-y-3">
                <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
                  Platillos seleccionados ({count})
                </span>
                {items.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="flex items-start gap-3.5 bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-3"
                  >
                    <img
                      src={item.img}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-white text-sm leading-tight truncate">{item.name}</p>
                      {item.selectedExtras && item.selectedExtras.length > 0 && (
                        <p className="text-[10px] text-stone-400 mt-0.5 line-clamp-2">
                          {item.selectedExtras.map((e) => e.name).join(", ")}
                        </p>
                      )}
                      <p className="text-orange-500 font-bold text-base mt-0.5">${item.price}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => onRemove(item)}
                        className="w-7 h-7 rounded-full border border-[#3b271b] bg-[#22150e] text-stone-300 hover:border-orange-500 hover:text-orange-500 flex items-center justify-center transition-colors cursor-pointer"
                        title="Disminuir cantidad"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                        </svg>
                      </button>
                      <span className="font-bold text-white text-sm w-5 text-center">{item.qty}</span>
                      <button
                        onClick={() => onAdd(item)}
                        className="w-7 h-7 rounded-full bg-orange-600 text-white flex items-center justify-center hover:bg-orange-500 transition-colors cursor-pointer"
                        title="Aumentar cantidad"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                      </button>
                      <button
                        onClick={() => onDelete(item)}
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
              </div>

              {/* ── DELIVERY FORM MATCHING maspedidos.menu SCREENSHOT ── */}
              {orderType === "domicilio" && (
                <div className="space-y-3.5 pt-2">
                  {/* Phone number with country prefix */}
                  <div className="bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-4 space-y-3">
                    <div>
                      <label className="text-xs font-bold text-stone-200 block mb-1">
                        Tu Nombre
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ej: Leonardo Ramos"
                        className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-stone-500 outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-stone-200 block mb-1">
                        Número telefónico
                      </label>
                      <div className="flex items-center gap-2 bg-[#120b07] border border-[#2e1d13] rounded-xl px-3 py-2 focus-within:border-emerald-500">
                        <span className="text-xs font-semibold text-stone-300 flex items-center gap-1 border-r border-[#2d1e15] pr-2 flex-shrink-0">
                          🇲🇽 +52
                        </span>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="222 123 4567"
                          className="w-full bg-transparent text-xs text-white placeholder-stone-500 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Ubicación / Compartir ubicación (Recomendado) */}
                  <div className="bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-4 text-center">
                    <div className="flex items-center justify-center gap-2 mb-1">
                      <span className="font-bold text-sm text-white">Ubicación</span>
                      <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Recomendado
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 mb-3 font-light">
                      El envío será más rápido
                    </p>

                    <button
                      type="button"
                      onClick={handleShareLocation}
                      disabled={gpsLoading}
                      className="w-full py-2.5 px-4 rounded-xl border border-emerald-500/60 bg-emerald-500/10 text-emerald-400 font-bold text-xs hover:bg-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {gpsLoading
                        ? "Detectando ubicación GPS..."
                        : gpsLocation
                        ? "Ubicación GPS compartida ✓"
                        : "Compartir ubicación"}
                    </button>

                    {gpsLocation && (
                      <p className="text-[11px] text-emerald-400 mt-2 font-medium flex items-center justify-center gap-1">
                        <CircleCheck className="mr-1 inline-block h-[1.1em] w-[1.1em] shrink-0 align-[-0.15em]" aria-hidden="true" /> Coordenadas listas ({gpsLocation.lat.toFixed(4)}, {gpsLocation.lng.toFixed(4)})
                      </p>
                    )}
                    {gpsError && (
                      <p className="text-[11px] text-amber-400 mt-2 font-light">
                        {gpsError}
                      </p>
                    )}
                  </div>

                  {/* Dirección Section (Colonia, Calle, Número, Entre calles, Referencias) */}
                  <div className="bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-4 space-y-3">
                    <p className="font-bold text-sm text-white text-center border-b border-[#2b1b12] pb-2">
                      Dirección de entrega
                    </p>

                    <div>
                      <label className="text-xs font-bold text-stone-300 block mb-1">
                        Colonia
                      </label>
                      <input
                        type="text"
                        value={colonia}
                        onChange={(e) => setColonia(e.target.value)}
                        placeholder="Ej: San Ángel / Centro"
                        className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3.5 py-2 text-xs text-white placeholder-stone-500 outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="text-xs font-bold text-stone-300 block mb-1">
                          Calle
                        </label>
                        <input
                          type="text"
                          required
                          value={calle}
                          onChange={(e) => setCalle(e.target.value)}
                          placeholder="Av. Revolución"
                          className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3.5 py-2 text-xs text-white placeholder-stone-500 outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-stone-300 block mb-1">
                          Número
                        </label>
                        <input
                          type="text"
                          required
                          value={numero}
                          onChange={(e) => setNumero(e.target.value)}
                          placeholder="#847"
                          className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3.5 py-2 text-xs text-white placeholder-stone-500 outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Zona de entrega */}
                    {zones.length > 0 && (
                      <div>
                        <label className="text-xs font-bold text-stone-300 block mb-1">
                          Zona de entrega
                        </label>
                        <select
                          value={deliveryZone}
                          onChange={(e) => setDeliveryZone(e.target.value)}
                          className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-emerald-500 cursor-pointer"
                        >
                          <option value="">Selecciona tu zona...</option>
                          {zones.map((z) => (
                            <option key={z.name} value={z.name}>
                              {z.name} {z.fee != null ? `· $${z.fee} envío` : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="text-xs font-bold text-stone-300 block mb-1">
                        Entre calles (opcional)
                      </label>
                      <input
                        type="text"
                        value={entreCalles}
                        onChange={(e) => setEntreCalles(e.target.value)}
                        placeholder="Calle 1 y calle 2"
                        className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3.5 py-2 text-xs text-white placeholder-stone-500 outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-stone-300 block mb-1">
                        Referencias (opcional)
                      </label>
                      <input
                        type="text"
                        value={referencias}
                        onChange={(e) => setReferencias(e.target.value)}
                        placeholder="Casa amarilla, zaguán negro"
                        className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3.5 py-2 text-xs text-white placeholder-stone-500 outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div className="bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-4 space-y-2.5">
                    <label className="text-xs font-bold text-stone-200 block">
                      Método de pago al recibir
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("efectivo")}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                          paymentMethod === "efectivo"
                            ? "bg-emerald-600/20 border-emerald-500 text-emerald-400"
                            : "bg-[#120b07] border-[#2e1d13] text-stone-400 hover:text-white"
                        }`}
                      >
                        Efectivo
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("transferencia")}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                          paymentMethod === "transferencia"
                            ? "bg-emerald-600/20 border-emerald-500 text-emerald-400"
                            : "bg-[#120b07] border-[#2e1d13] text-stone-400 hover:text-white"
                        }`}
                      >
                        Transferencia
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("tarjeta")}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                          paymentMethod === "tarjeta"
                            ? "bg-emerald-600/20 border-emerald-500 text-emerald-400"
                            : "bg-[#120b07] border-[#2e1d13] text-stone-400 hover:text-white"
                        }`}
                      >
                        Tarjeta
                      </button>
                    </div>

                    {paymentMethod === "efectivo" && (
                      <div className="pt-2">
                        <label className="text-[11px] text-stone-400 block mb-1 font-medium">
                          ¿Con cuánto billete pagarás? (para llevarte cambio)
                        </label>
                        <input
                          type="text"
                          value={cashChangeFor}
                          onChange={(e) => setCashChangeFor(e.target.value)}
                          placeholder="Ej: Pago con billete de $500"
                          className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3 py-2 text-xs text-white placeholder-stone-500 outline-none focus:border-emerald-500"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Takeout simple form */}
              {orderType === "llevar" && (
                <div className="bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-4 space-y-3 pt-2">
                  <p className="font-bold text-sm text-amber-400">Datos para recoger en sucursal</p>
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1">Tu Nombre</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nombre de quien recoge"
                      className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1">Teléfono</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Para avisarte cuando esté empacado"
                      className="w-full bg-[#120b07] border border-[#2e1d13] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">Método de pago</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["efectivo", "transferencia", "tarjeta"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-all border cursor-pointer capitalize ${
                            paymentMethod === m
                              ? "bg-amber-600/20 border-amber-500 text-amber-400"
                              : "bg-[#120b07] border-[#2e1d13] text-stone-400 hover:text-white"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Kitchen Special Notes */}
              <div className="bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-3.5">
                <label className="text-xs font-bold text-stone-300 block mb-1.5">
                  <NotebookPen className="mr-1.5 inline-block h-[1.1em] w-[1.1em] shrink-0 align-[-0.15em]" aria-hidden="true" /> Nota para cocina (opcional)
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
          <div className="px-6 py-4 border-t border-[#2c1c13] space-y-3 bg-[#110b07]">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-stone-400">
                <span>Subtotal ({count} {count === 1 ? "platillo" : "platillos"})</span>
                <span className="font-semibold text-white">${subtotal}</span>
              </div>
              {orderType === "domicilio" && (
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span>Envío a domicilio</span>
                  <span className="font-semibold text-emerald-400">
                    {deliveryFee > 0 ? `+$${deliveryFee}` : "Gratis"}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1 border-t border-[#25170f]">
                <span className="text-sm font-bold text-white uppercase tracking-wider">Total</span>
                <span className="font-serif text-3xl font-black text-orange-500">${total}</span>
              </div>
            </div>

            <button
              onClick={handleSendOrder}
              className={`w-full py-4 rounded-xl font-bold text-sm flex flex-col items-center justify-center gap-0.5 shadow-xl hover:scale-[1.01] active:scale-[0.98] transition-all cursor-pointer ${
                orderType === "domicilio"
                  ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white"
                  : "bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                {orderType === "domicilio"
                  ? "Pedir a domicilio por WhatsApp"
                  : "Enviar pedido a cocina & WhatsApp"}
              </div>
              <span className="text-[10px] opacity-80 font-normal">
                Comanda en vivo en KDS + Confirmación por WhatsApp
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
