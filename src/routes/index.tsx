import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  type Order,
  type OrderStatus,
  TABLE_TOKENS,
  createOrder,
  subscribeToOrders,
} from "../lib/orders-store";
import { getAdminMenuItems, type AdminMenuItem } from "../lib/admin-store";

export const Route = createFileRoute("/")({
  component: Home,
});

// ── Cart types ────────────────────────────────────────────────────────────────
type CartItem = {
  id: string;
  name: string;
  price: number;
  img: string;
  qty: number;
};

type MenuItem = {
  id: string;
  name: string;
  price: number;
  desc: string;
  img: string;
  category: "Burritos" | "Tortas" | "Tacos";
  badge?: string;
};

const menuList: MenuItem[] = [
  {
    id: "burrito-patron",
    category: "Burritos",
    badge: "EL MÁS PEDIDO",
    name: "Burrito El Patrón",
    price: 110,
    desc: "El mejor burrito de la ciudad. Tortilla de harina recién hecha, carne asada, arroz, frijoles puercos, queso Oaxaca fundido, aguacate y pico de gallo.",
    img: "/burrito 1.jpg",
  },
  {
    id: "burrito-norteno",
    category: "Burritos",
    name: "Burrito Norteño",
    price: 95,
    desc: "Carne deshebrada en salsa roja, frijoles refritos, queso fundido, aguacate y crema. Tortilla grande de harina.",
    img: "/burrito 2.jpg",
  },
  {
    id: "burrito-bistec",
    category: "Burritos",
    name: "Burrito de Bistec",
    price: 105,
    desc: "Bistec a la plancha en tiras, pimientos asados, cebolla, queso fundido y salsa de la casa. Generoso y jugoso.",
    img: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=800&q=85&auto=format",
  },
  {
    id: "torta-cubana",
    category: "Tortas",
    badge: "LA MÁS PEDIDA",
    name: "Torta Cubana",
    price: 120,
    desc: "Milanesa crujiente, pierna horneada, jamón ahumado, salchicha dorada, queso Oaxaca fundido, aguacate y frijoles en pan telera artesanal.",
    img: "/torta 1.jpg",
  },
  {
    id: "torta-ahogada",
    category: "Tortas",
    name: "Torta Ahogada",
    price: 95,
    desc: "Birote salado con carnitas doradas, bañado en salsa caliente de jitomate y especias con cebolla morada desflemada.",
    img: "/torta 2.jpg",
  },
  {
    id: "torta-milanesa",
    category: "Tortas",
    name: "Torta de Milanesa",
    price: 90,
    desc: "Milanesa empanizada dorada, frijoles refritos, aguacate hass, jitomate, cebolla blanca y aderezo especial de la casa.",
    img: "https://images.unsplash.com/photo-1555243896-c709bfa0b564?w=800&q=85&auto=format",
  },
  {
    id: "tacos-pastor",
    category: "Tacos",
    badge: "EL FAVORITO",
    name: "Tacos al Pastor",
    price: 70,
    desc: "Orden de 3 tacos. Carne marinada en achiote tradicional al trompo con piña asada, cebollita picada, cilantro y salsa verde.",
    img: "/tacos 1.jpg",
  },
  {
    id: "tacos-asada",
    category: "Tacos",
    name: "Tacos de Asada",
    price: 80,
    desc: "Orden de 3 tacos. Carne de res asada al carbón de mezquite en tortillas recién salidas del comal con guacamole artesanal.",
    img: "https://images.unsplash.com/photo-1613514785943-29006d4550fa?w=800&q=85&auto=format",
  },
  {
    id: "tacos-birria",
    category: "Tacos",
    badge: "CON CONSOMÉ",
    name: "Quesabirrias",
    price: 85,
    desc: "3 quesadillas con carne jugosa de birria doradas al comal, cilantro, cebolla y su tazón de consomé caliente para chopear.",
    img: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=800&q=85&auto=format",
  },
];

const specialties = [
  {
    name: "Burrito Supreme",
    price: "$119",
    desc: "Carnitas, arroz, frijoles, queso, guacamole, crema y salsa roja. El rey de los burritos.",
    img: "https://images.unsplash.com/photo-1553313371-13d755535a7d?w=500&q=85&auto=format",
  },
  {
    name: "Tacos al Pastor",
    price: "$65",
    desc: "Orden de 3. Carne de cerdo marinada con achiote, piña asada, cebolla y cilantro.",
    img: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=500&q=85&auto=format",
  },
  {
    name: "Torta Cubana",
    price: "$95",
    desc: "Milanesa, pierna, jamón, salchicha, queso, aguacate, frijoles y chipotle.",
    img: "https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?w=500&q=85&auto=format",
  },

  {
    name: "Burrito de Desayuno",
    price: "$89",
    desc: "Huevo revuelto, chorizo, frijoles, queso y salsa verde.",
    img: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=85&auto=format",
  },
];


const marqueeItems = [
  "BURRITOS BIEN RICOS",
  "TACOS DE ASADA",
  "TORTAS CUBANAS",
  "SALSAS CASERAS",
];

function Star({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -60px 0px" }
    );
    document
      .querySelectorAll(".reveal, .reveal-left, .reveal-right, .reveal-scale")
      .forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function useCounter(target: number, active: boolean, duration = 1600) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, duration]);
  return n;
}

function Counter({ target, label }: { target: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const n = useCounter(target, active);
  return (
    <div ref={ref}>
      <p className="font-display text-3xl text-carb tabular-nums">{n}</p>
      <p className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wider">{label}</p>
    </div>
  );
}

function HeroCarousel() {
  const images = [
    "/burrito 1.jpg",
    "/burrito 2.jpg",
    "/torta 1.jpg",
    "/torta 2.jpg",
    "/tacos 1.jpg"
  ];
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % images.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="absolute inset-0 bg-carb z-0">
      {images.map((src, i) => (
        <img
          key={src}
          src={src}
          alt={`Galería ${i + 1}`}
          style={{ transition: 'opacity 0.8s ease-in-out, transform 10s ease-out' }}
          className={`absolute inset-0 w-full h-full object-cover origin-center ${i === current ? "opacity-100 scale-110" : "opacity-0 scale-100"}`}
        />
      ))}
    </div>
  );
}

// ── Cart Drawer ───────────────────────────────────────────────────────────────
function CartDrawer({
  open,
  onClose,
  items,
  tableToken,
  onAdd,
  onRemove,
  onDelete,
  onCheckout,
}: {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  tableToken: string;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onDelete: (id: string) => void;
  onCheckout: (notes: string) => void;
}) {
  const [notes, setNotes] = useState("");
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const table = TABLE_TOKENS[tableToken] || { tableName: "Mesa 5", zone: "Interior", type: "mesa" };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm transition-opacity duration-400 ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
      />
      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 bottom-0 z-[80] w-full max-w-[420px] bg-[#140e09] text-white border-l border-[#2c1c13] flex flex-col shadow-2xl transition-transform duration-500 ${open ? "translate-x-0" : "translate-x-full"}`}
        style={{ transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }}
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

        {/* Items */}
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
                <div key={item.id} className="flex items-center gap-3.5 bg-[#1b120c] border border-[#2b1b12] rounded-2xl p-3">
                  <img src={item.img} alt={item.name} className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-white text-sm leading-tight truncate">{item.name}</p>
                    <p className="text-orange-500 font-bold text-base mt-0.5">${item.price}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => onRemove(item.id)}
                      className="w-7 h-7 rounded-full border border-[#3b271b] bg-[#22150e] text-stone-300 hover:border-orange-500 hover:text-orange-500 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                      </svg>
                    </button>
                    <span className="font-bold text-white text-sm w-5 text-center">{item.qty}</span>
                    <button
                      onClick={() => onAdd(item.id)}
                      className="w-7 h-7 rounded-full bg-orange-600 text-white flex items-center justify-center hover:bg-orange-500 transition-colors cursor-pointer"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                    <button
                      onClick={() => onDelete(item.id)}
                      className="w-7 h-7 rounded-full hover:bg-red-500/20 text-stone-500 hover:text-red-400 flex items-center justify-center ml-1 transition-colors cursor-pointer"
                      aria-label="Eliminar"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#2c1c13] space-y-4 bg-[#110b07]">
            <div className="flex items-center justify-between">
              <span className="text-stone-400 text-sm">{count} {count === 1 ? "platillo" : "platillos"}</span>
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

// ── Live Order Tracking Modal ─────────────────────────────────────────────────
function OrderTrackingModal({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  if (!order) return null;

  const steps = [
    { key: "recibido", label: "Pedido recibido", desc: "Guardado en el sistema", emoji: "🟡" },
    { key: "en_preparacion", label: "En preparación", desc: "Cocina está preparando tus platillos...", emoji: "👨‍🍳" },
    { key: "listo", label: "Listo para servir", desc: "El mesero lleva la comanda a tu mesa", emoji: "🍽️" },
    { key: "entregado", label: "Entregado", desc: "¡Buen provecho! Mesa atendida", emoji: "✅" },
  ];

  const currentIdx = steps.findIndex((s) => s.key === order.status);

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
              📍 {order.tableName} · Zona {order.zone}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#22160e] text-stone-400 hover:text-white flex items-center justify-center cursor-pointer text-sm"
          >
            &times;
          </button>
        </div>

        {/* Real-time Stepper */}
        <div className="py-6 space-y-4">
          {steps.map((st, i) => {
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
                    {isDone && !isCurrent ? "✓" : st.emoji}
                  </div>
                  {i < steps.length - 1 && (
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
          + Agregar más platillos a mi mesa
        </button>
      </div>
    </>
  );
}

function Home() {
  useReveal();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [menuItems, setMenuItems] = useState<AdminMenuItem[]>(getAdminMenuItems());
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const categories = ["Todos", "Burritos", "Tortas", "Tacos"] as const;
  const scrollerRef = useRef<HTMLDivElement>(null);

  // Sync menu when updated by Admin Panel
  useEffect(() => {
    setMenuItems(getAdminMenuItems());
    const handleMenuUpdated = (e: Event) => {
      const ce = e as CustomEvent<AdminMenuItem[]>;
      if (ce.detail) setMenuItems(ce.detail);
      else setMenuItems(getAdminMenuItems());
    };
    window.addEventListener("patron:menu-updated", handleMenuUpdated);
    return () => window.removeEventListener("patron:menu-updated", handleMenuUpdated);
  }, []);

  // Table token & Live order tracking state
  const [tableToken, setTableToken] = useState<string>("k3x9");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [trackingOpen, setTrackingOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const t = params.get("t");
      if (t && TABLE_TOKENS[t]) {
        setTableToken(t);
      }
    }
  }, []);

  // Listen to live status updates from Kitchen KDS
  useEffect(() => {
    const unsubscribe = subscribeToOrders((allOrders) => {
      if (activeOrder) {
        const current = allOrders.find((o) => o.id === activeOrder.id);
        if (current) {
          setActiveOrder(current);
        }
      }
    });
    return unsubscribe;
  }, [activeOrder]);

  const filteredMenuItems = selectedCategory === "Todos" 
    ? menuList 
    : menuList.filter(item => item.category === selectedCategory);

  const addToCart = useCallback((item: Omit<CartItem, "qty">) => {
    setCartItems((prev) => {
      const exists = prev.find((i) => i.id === item.id);
      if (exists) return prev.map((i) => i.id === item.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...item, qty: 1 }];
    });
    setCartOpen(true);
  }, []);

  const incrementQty = useCallback((id: string) => {
    setCartItems((prev) => prev.map((i) => i.id === id ? { ...i, qty: i.qty + 1 } : i));
  }, []);

  const decrementQty = useCallback((id: string) => {
    setCartItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (!item) return prev;
      if (item.qty <= 1) return prev.filter((i) => i.id !== id);
      return prev.map((i) => i.id === id ? { ...i, qty: i.qty - 1 } : i);
    });
  }, []);

  const deleteItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);

  // Send Order Flow: 1) Save to KDS Store -> 2) Open WhatsApp -> 3) Open Tracking Stepper
  const handleCheckout = (notes: string) => {
    if (cartItems.length === 0) return;
    const currentTable = TABLE_TOKENS[tableToken] || { tableName: "Mesa 5", zone: "Interior", type: "mesa" };
    const order = createOrder(tableToken, cartItems, notes);

    setActiveOrder(order);
    setCartItems([]);
    setCartOpen(false);
    setTrackingOpen(true);

    const total = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
    const whatsappMsg = encodeURIComponent(
      `🌮 *NUEVO PEDIDO #${order.orderNumber}*\n` +
      `📍 *${currentTable.tableName}* (Zona ${currentTable.zone})\n\n` +
      cartItems.map((i) => `• ${i.qty}× ${i.name} — $${i.price * i.qty}`).join("\n") +
      (notes ? `\n\n📝 *Nota:* ${notes}` : "") +
      `\n\n*Total:* $${total}`
    );
    window.open(`https://wa.me/525512345678?text=${whatsappMsg}`, "_blank");
  };

  const currentTableInfo = TABLE_TOKENS[tableToken] || { tableName: "Mesa 5", zone: "Interior", type: "mesa" };

  useEffect(() => {
    const onScroll = () => {
      const s = window.scrollY;
      setScrolled(s > 40);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? s / h : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollBy = (dx: number) => scrollerRef.current?.scrollBy({ left: dx, behavior: "smooth" });

  return (
    <div className="bg-manteca text-carb overflow-x-hidden">
      <div className="noise-overlay" aria-hidden />

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        tableToken={tableToken}
        onAdd={incrementQty}
        onRemove={decrementQty}
        onDelete={deleteItem}
        onCheckout={handleCheckout}
      />

      {/* Live Order Tracking Modal */}
      {trackingOpen && activeOrder && (
        <OrderTrackingModal
          order={activeOrder}
          onClose={() => setTrackingOpen(false)}
        />
      )}

      {/* Scroll progress */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-[100] bg-transparent">
        <div
          className="h-full bg-terra origin-left"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {/* Navigation */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? "nav-scrolled" : ""}`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="flex items-center justify-between h-[72px]">
            <a href="#" className="flex items-center gap-3 group">
              <div className="w-9 h-9 bg-terra rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                <svg
                  className="w-4 h-4 text-manteca"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M4 12h16M4 12l4-4m-4 4l4 4" />
                </svg>
              </div>
              <span className="font-display text-2xl tracking-wide text-carb leading-none">
                EL SAZÓN
              </span>
            </a>

            <div className="hidden md:flex items-center gap-8">
              {[
                ["Menú", "#menu"],
                ["La Experiencia", "#experiencia"],
                ["Historia", "#historia"],
                ["Visítanos", "#contacto"],
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  className="text-sm font-medium text-muted-foreground hover:text-terra transition-colors duration-200 relative group"
                >
                  {label}
                  <span className="absolute -bottom-1 left-0 w-0 h-[1.5px] bg-terra transition-all duration-300 group-hover:w-full" />
                </a>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {/* Table QR Token Selector */}
              <div className="hidden sm:flex items-center gap-1.5 bg-[#1a120c] border border-[#2d1e15] rounded-full px-3 py-1.5 text-xs text-white">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold">📍 {currentTableInfo.tableName}</span>
                <span className="text-[11px] text-stone-400">({currentTableInfo.zone})</span>
                <select
                  value={tableToken}
                  onChange={(e) => setTableToken(e.target.value)}
                  className="bg-transparent text-stone-400 hover:text-white text-xs ml-1 outline-none cursor-pointer"
                  title="Cambiar QR de mesa para probar"
                >
                  <option value="k3x9" className="bg-stone-900 text-white">Mesa 5 (Interior)</option>
                  <option value="m2a1" className="bg-stone-900 text-white">Mesa 1 (Terraza)</option>
                  <option value="b4c8" className="bg-stone-900 text-white">Mesa 8 (Barra)</option>
                  <option value="t7p2" className="bg-stone-900 text-white">Mesa 12 (Jardín)</option>
                  <option value="llevar" className="bg-stone-900 text-white">Para Llevar</option>
                </select>
              </div>

              {/* Active Order Tracker Button */}
              {activeOrder && (
                <button
                  onClick={() => setTrackingOpen(true)}
                  className="px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold hover:bg-emerald-500 hover:text-black transition-all cursor-pointer flex items-center gap-1.5 animate-pulse"
                >
                  <span>🍽️</span> Orden #{activeOrder.orderNumber}
                </button>
              )}

              {/* Link to Kitchen Display */}
              <Link
                to="/cocina"
                target="_blank"
                className="hidden lg:flex px-3.5 py-1.5 rounded-full border border-orange-500/40 bg-orange-600/10 text-orange-400 hover:bg-orange-600 hover:text-white text-xs font-bold transition-all items-center gap-1.5"
                title="Abrir pantalla de cocina en pestaña nueva"
              >
                <span>👨‍🍳</span> Cocina KDS ↗
              </Link>

              {/* Link to Admin Panel */}
              <Link
                to="/admin"
                target="_blank"
                className="hidden xl:flex px-3.5 py-1.5 rounded-full border border-amber-500/40 bg-amber-600/10 text-amber-400 hover:bg-amber-600 hover:text-white text-xs font-bold transition-all items-center gap-1.5"
                title="Abrir panel de administración"
              >
                <span>👑</span> Admin ↗
              </Link>

              <button
                onClick={() => setCartOpen(true)}
                className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary transition-colors"
                aria-label="Abrir carrito"
              >
                <svg className="w-5 h-5 text-carb" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-terra text-manteca text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{cartCount}</span>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 md:hidden">
              <button
                onClick={() => setCartOpen(true)}
                className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary transition-colors"
                aria-label="Abrir carrito"
              >
                <svg className="w-5 h-5 text-carb" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-terra text-manteca text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{cartCount}</span>
                )}
              </button>
              <button
                onClick={() => setMobileOpen(true)}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary transition-colors"
                aria-label="Abrir menú"
              >
                <svg
                  className="w-6 h-6 text-carb"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      <div
        className={`fixed inset-0 z-[60] bg-manteca flex flex-col transition-transform duration-400 ${mobileOpen ? "translate-x-0" : "translate-x-full"}`}
        style={{ transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }}
      >
        <div className="flex items-center justify-between px-6 h-[72px]">
          <span className="font-display text-2xl tracking-wide text-carb">EL SAZÓN</span>
          <button
            onClick={() => setMobileOpen(false)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary transition-colors"
            aria-label="Cerrar menú"
          >
            <svg
              className="w-6 h-6 text-carb"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 flex flex-col justify-center px-10 gap-8">
          {[
            ["MENÚ", "#menu"],
            ["LA EXPERIENCIA", "#experiencia"],
            ["HISTORIA", "#historia"],
            ["VISÍTANOS", "#contacto"],
          ].map(([l, h]) => (
            <a
              key={h}
              href={h}
              onClick={() => setMobileOpen(false)}
              className="font-display text-5xl text-carb hover:text-terra transition-colors"
            >
              {l}
            </a>
          ))}
        </div>
        <div className="px-10 pb-12">
          <p className="text-sm text-muted-foreground">Av. Revolución 847, CDMX</p>
          <p className="text-sm text-muted-foreground mt-1">Lun — Dom · 9am a 11pm</p>
        </div>
      </div>

      {/* Hero */}
      {/* Fullscreen Premium Hero */}
      <section className="relative h-screen w-full flex items-center justify-center overflow-hidden bg-carb">
        <HeroCarousel />
        <div className="absolute inset-0 bg-carb/60 z-10" />
        
        <div className="relative z-20 w-full max-w-7xl mx-auto px-6 lg:px-10 flex flex-col items-center text-center">
          <div className="hero-entrance flex items-center gap-4 mb-6">
             <span className="w-12 h-[1px] bg-terra" />
             <span className="text-sm font-semibold tracking-[0.3em] uppercase text-terra">
               La Nueva Tradición
             </span>
             <span className="w-12 h-[1px] bg-terra" />
          </div>

          <h1 className="hero-entrance hero-entrance-delay-1 font-display text-[clamp(4rem,12vw,9rem)] leading-[0.85] text-manteca mb-8">
            EL SAZÓN
            <br />
            <span className="text-terra italic">DEL PATRÓN</span>
          </h1>

          <p className="hero-entrance hero-entrance-delay-2 text-manteca/80 text-lg md:text-2xl leading-relaxed max-w-3xl mb-12 font-light">
            Tortas y burritos de alta gama. Paco Ramos redefine el sabor de la calle con técnica impecable, fuego y pasión inquebrantable.
          </p>

          <div className="hero-entrance hero-entrance-delay-3 flex flex-wrap justify-center items-center gap-6">
            <a
              href="#menu"
              className="btn-primary bg-terra text-manteca px-10 py-4 rounded-full text-sm font-semibold hover:bg-salsa transition-all duration-300 inline-flex items-center gap-3 group"
            >
              Descubrir Menú
              <svg className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
            </a>
            <a
              href="#experiencia"
              className="px-10 py-4 rounded-full text-sm font-semibold text-manteca border border-manteca/30 hover:border-terra hover:text-terra transition-all duration-300"
            >
              La Experiencia
            </a>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-3 scroll-indicator">
          <span className="text-[10px] uppercase tracking-[0.2em] text-manteca/60 font-medium">
            Descubrir
          </span>
          <div className="w-[1px] h-12 bg-gradient-to-b from-terra to-transparent" />
        </div>
      </section>

      {/* Marquee */}
      <section className="bg-carb py-5 overflow-hidden">
        <div className="flex whitespace-nowrap">
          <div className="marquee-track flex items-center gap-8 pr-8">
            {Array.from({ length: 2 }).flatMap((_, i) =>
              marqueeItems.map((item, j) => (
                <span key={`${i}-${j}`} className="flex items-center gap-8">
                  <span className="font-display text-2xl md:text-3xl text-manteca/90 tracking-wide">
                    {item}
                  </span>
                  <span className="text-terra text-xl">◆</span>
                </span>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Philosophy */}
      <section className="py-28 md:py-36 bg-manteca relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5 reveal-left">
              <div className="relative">
                <div className="img-zoom-container rounded-[2rem] overflow-hidden shadow-2xl aspect-[3/4]">
                  <img
                    src="https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=800&q=85&auto=format"
                    alt="Preparación de tacos al pastor con piña y cilantro fresco"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-6 -right-6 lg:-right-10 bg-carb text-manteca rounded-2xl px-6 py-5 shadow-xl">
                  <p className="font-display text-4xl leading-none">100%</p>
                  <p className="text-xs text-manteca/60 mt-1 uppercase tracking-wider">
                    Hecho a mano
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 lg:col-start-7">
              <div className="reveal">
                <span className="text-xs font-semibold tracking-[0.25em] uppercase text-terra mb-4 block">
                  Nuestra Filosofía
                </span>
                <h2 className="font-display text-5xl md:text-6xl text-carb leading-[0.92] mb-8">
                  Sabor que
                  <br />
                  <span className="text-terra italic font-serif text-5xl md:text-6xl">
                    se siente
                  </span>
                </h2>
              </div>
              <p className="reveal reveal-delay-1 text-muted-foreground text-lg leading-relaxed mb-6 font-light">
                Cada tortilla se presiona a mano en el momento. La carne de res para los taquitos
                se marina con chile guajillo, ajo y cítricos durante 24 horas antes de tocar el
                comal. No hay atajos, no hay congeladores.
              </p>
              <p className="reveal reveal-delay-2 text-muted-foreground text-lg leading-relaxed mb-10 font-light">
                Las salsas se muelen diariamente en molcajete de piedra volcánica — tomatillo con
                habanero, chile de árbol tostado, y la clásica verde de aguacate con cilantro del
                mercado.
              </p>
              <div className="reveal reveal-delay-3 grid grid-cols-2 gap-6">
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                    style={{ background: "color-mix(in oklch, var(--terra) 10%, transparent)" }}
                  >
                    <svg
                      className="w-5 h-5 text-terra"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-carb text-sm mb-1">Masa Nixtamalizada</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Maíz azul cocido en cal para sabor auténtico
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                    style={{ background: "color-mix(in oklch, var(--verde) 10%, transparent)" }}
                  >
                    <svg
                      className="w-5 h-5 text-verde"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-carb text-sm mb-1">Marinado Lento</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      24 horas de reposo para jugosidad perfecta
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── REAL DARK MENU SECTION MATCHING SCREENSHOT ── */}
      <section id="menu" className="py-24 md:py-32 bg-[#0d0805] text-white relative overflow-hidden">
        {/* Subtle orange ambient glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-orange-600/10 blur-[130px] pointer-events-none rounded-full" />

        <div className="max-w-7xl mx-auto px-6 lg:px-10 relative z-10">
          
          {/* Header Title */}
          <div className="text-center mb-10">
            <span className="text-xs font-bold tracking-[0.25em] uppercase text-orange-500 mb-3 block">
              Menú Tradicional
            </span>
            <h2 className="font-serif text-4xl md:text-6xl font-black text-white leading-tight mb-4">
              EL AUTÉNTICO SAZÓN
            </h2>
            <p className="text-stone-400 max-w-lg mx-auto text-sm md:text-base font-light">
              Preparado al comal con recetas caseras, carne fresca y el toque del Patrón.
            </p>
          </div>

          {/* Categories Filter Tabs (Centered matching screenshot) */}
          <div className="flex items-center justify-center gap-3 mb-14 flex-wrap">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-7 py-2.5 rounded-full text-sm font-bold transition-all duration-300 cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 text-white shadow-[0_0_24px_rgba(234,88,12,0.6)] border border-orange-400/50 scale-105"
                      : "bg-[#18110b] text-stone-300 hover:text-white border border-[#2b1c13] hover:border-orange-500/40 hover:bg-[#22160e]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Menu Grid (3 Columns matching screenshot) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredMenuItems.map((item) => {
              const isAgotado = item.available === false;
              return (
                <div
                  key={item.id}
                  className={`group bg-[#160f0a] rounded-3xl overflow-hidden border shadow-2xl transition-all duration-300 flex flex-col ${
                    isAgotado
                      ? "border-red-950/40 opacity-50 grayscale-[0.4]"
                      : "border-[#271911] hover:border-orange-500/50 hover:-translate-y-1.5"
                  }`}
                >
                  {/* Image Wrap */}
                  <div className="relative aspect-[16/11] w-full overflow-hidden bg-black/40">
                    <img
                      src={item.img}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#160f0a] via-transparent to-black/20 pointer-events-none" />
                    {item.badge && !isAgotado && (
                      <span className="absolute top-4 left-4 bg-gradient-to-r from-orange-500 to-amber-600 text-white text-[11px] font-black tracking-wider uppercase px-3.5 py-1.5 rounded-full shadow-lg">
                        {item.badge}
                      </span>
                    )}
                    {isAgotado && (
                      <span className="absolute top-4 left-4 bg-red-600 text-white text-[11px] font-black tracking-wider uppercase px-3.5 py-1.5 rounded-full shadow-lg">
                        Agotado por hoy
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex flex-col flex-1 justify-between gap-5">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2.5">
                        <h3 className="font-serif text-xl md:text-2xl font-bold text-white tracking-tight leading-tight">
                          {item.name}
                        </h3>
                        <span className="text-xl font-extrabold text-orange-500 tabular-nums">
                          ${item.price}
                        </span>
                      </div>
                      <p className="text-stone-400 text-xs md:text-sm font-light leading-relaxed">
                        {item.desc}
                      </p>
                    </div>

                    <button
                      disabled={isAgotado}
                      onClick={() =>
                        !isAgotado &&
                        addToCart({
                          id: item.id,
                          name: item.name,
                          price: item.price,
                          img: item.img,
                        })
                      }
                      className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm tracking-wide transition-all flex items-center justify-center gap-2 ${
                        isAgotado
                          ? "bg-stone-800 text-stone-500 cursor-not-allowed border border-stone-700"
                          : "bg-gradient-to-r from-orange-500 via-orange-600 to-amber-700 hover:from-orange-400 hover:to-amber-500 text-white shadow-[0_4px_16px_rgba(234,88,12,0.35)] hover:shadow-[0_6px_24px_rgba(234,88,12,0.55)] active:scale-[0.98] cursor-pointer"
                      }`}
                    >
                      <span>{isAgotado ? "⚠️" : "+"}</span>{" "}
                      {isAgotado ? "Agotado por hoy" : "Agregar al carrito"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* Experience */}
      <section
        id="experiencia"
        className="relative min-h-[70vh] flex items-center overflow-hidden"
      >
        <iframe
          src="https://www.youtube.com/embed/wCiArIh1_tQ?autoplay=1&mute=1&controls=0&loop=1&playlist=wCiArIh1_tQ&showinfo=0&modestbranding=1"
          className="absolute inset-0 w-full h-full object-cover scale-[1.35] pointer-events-none"
          allow="autoplay; encrypted-media"
          frameBorder="0"
        />
        <div className="absolute inset-0 bg-carb/60" />
        <div className="relative max-w-7xl mx-auto px-6 lg:px-10 py-28 md:py-40 text-center w-full">
          <span className="text-xs font-semibold tracking-[0.25em] uppercase text-terra mb-4 block reveal">
            La Experiencia
          </span>
          <h2 className="reveal font-display text-5xl md:text-7xl lg:text-8xl text-manteca leading-[0.9] mb-6">
            SABOR QUE
            <br />
            <span className="text-terra">SE VE</span>
          </h2>
          <p className="reveal reveal-delay-1 text-manteca/70 text-lg max-w-md mx-auto font-light leading-relaxed">
            Desde el primer corte de la carne hasta el último doblez de la tortilla. Así se hace la
            magia.
          </p>
        </div>
      </section>

      <div className="relative bg-manteca py-28 md:py-36">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid lg:grid-cols-3 gap-10">
            {[
              {
                color: "terra",
                title: "Carne al Carbón",
                desc: "La parrilla de carbón de mesquite le da ese sabor ahumado que no se consigue con gas. Cada corte se hace al momento.",
                path: "M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z",
              },
              {
                color: "verde",
                title: "Ingredientes Locales",
                desc: "El cilantro viene del mercado de Jamaica. El queso, de los productores de Aculco. La crema, de Toluca.",
                path: "M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064",
              },
              {
                color: "oro",
                title: "Sin Esperar",
                desc: "Tu orden lista en menos de 8 minutos. Rápido, pero sin apresurar el sabor. La calle sabe esperar lo bueno.",
                path: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
              },
            ].map((c, i) => (
              <div key={c.title} className={`reveal reveal-delay-${i + 1}`}>
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6"
                  style={{ background: `color-mix(in oklch, var(--${c.color}) 10%, transparent)` }}
                >
                  <svg
                    className={`w-6 h-6 text-${c.color}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d={c.path} />
                  </svg>
                </div>
                <h3 className="font-display text-2xl text-carb mb-3">{c.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed font-light">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Specialties horizontal scroll */}
      <section className="py-28 md:py-36 bg-manteca overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 mb-14">
          <div className="flex items-end justify-between reveal">
            <div>
              <span className="text-xs font-semibold tracking-[0.25em] uppercase text-terra mb-4 block">
                Especialidades
              </span>
              <h2 className="font-display text-5xl md:text-6xl text-carb leading-[0.92]">
                LO MÁS
                <br />
                <span className="text-terra">PEDIDO</span>
              </h2>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => scrollBy(-360)}
                className="w-12 h-12 rounded-full border border-border flex items-center justify-center hover:border-terra hover:text-terra transition-all duration-300"
                aria-label="Anterior"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={() => scrollBy(360)}
                className="w-12 h-12 rounded-full border border-border flex items-center justify-center hover:border-terra hover:text-terra transition-all duration-300"
                aria-label="Siguiente"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div
          ref={scrollerRef}
          className="menu-scroll flex gap-5 overflow-x-auto px-6 lg:px-10 pb-4 snap-x snap-mandatory"
        >
          {specialties.map((s, i) => (
            <div
              key={s.name}
              className={`snap-start flex-shrink-0 w-[300px] md:w-[340px] reveal reveal-delay-${(i % 4) + 1}`}
            >
              <div className="bg-card rounded-[1.5rem] overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-500">
                <div className="img-zoom-container aspect-[4/3]">
                  <img src={s.img} alt={s.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-display text-2xl text-carb">{s.name}</h3>
                    <span className="font-display text-xl text-terra">{s.price}</span>
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed mb-4 font-light">
                    {s.desc}
                  </p>
                  <button
                    onClick={() => addToCart({ id: s.name, name: s.name, price: parsePrice(s.price), img: s.img })}
                    className="w-full py-3 rounded-xl bg-secondary text-carb text-sm font-semibold hover:bg-terra hover:text-manteca transition-all duration-300 flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Agregar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Story */}
      <section id="historia" className="py-28 md:py-36 bg-carb relative grain-dark overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
            <div className="reveal-left">
              <span className="text-xs font-semibold tracking-[0.25em] uppercase text-terra mb-4 block">
                Nuestra Historia
              </span>
              <h2 className="font-display text-5xl md:text-6xl text-manteca leading-[0.92] mb-8">
                DE LA CALLE
                <br />
                <span className="text-terra italic font-serif text-5xl md:text-6xl">
                  al corazón
                </span>
              </h2>
              <div className="space-y-5">
                <p className="text-manteca/60 text-base leading-relaxed font-light">
                  Todo empezó en 1987, cuando Doña Lupe instaló su comal de tres quemadores en la
                  esquina de Revolución y Allende. Con $200 pesos de ahorro, compró un kilo de masa
                  y medio de carnitas.
                </p>
                <p className="text-manteca/60 text-base leading-relaxed font-light">
                  No tenía toldo, no tenía sillas. Solo tortillas calientes, carne jugosa, y una
                  salsa que hacía llorar de felicidad. La fila creció. Los vecinos trajeron a sus
                  hijos, y los hijos trajeron a los suyos.
                </p>
                <p className="text-manteca/60 text-base leading-relaxed font-light">
                  Hoy, El Sazón Callejero sigue en la misma esquina. La receta de la salsa sigue
                  siendo secreto familiar. Y la fila... bueno, la fila sigue creciendo.
                </p>
              </div>
              <div className="flex items-center gap-4 mt-10">
                <div
                  className="w-14 h-14 rounded-full overflow-hidden border-2"
                  style={{ borderColor: "color-mix(in oklch, var(--terra) 30%, transparent)" }}
                >
                  <img
                    src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80&auto=format"
                    alt="Doña Lupe, fundadora"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-manteca font-semibold text-sm">Doña Lupe García</p>
                  <p className="text-manteca/50 text-xs">Fundadora & Maestra del Sazón</p>
                </div>
              </div>
            </div>

            <div className="reveal-right">
              <div className="relative">
                <div className="rounded-[2rem] overflow-hidden shadow-2xl">
                  <img
                    src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&q=85&auto=format"
                    alt="Puesto de tacos callejero mexicano"
                    className="w-full h-full object-cover aspect-[4/5]"
                  />
                </div>
                <div className="absolute -bottom-5 -left-5 bg-terra text-manteca rounded-2xl px-6 py-4 shadow-xl">
                  <p className="font-display text-4xl leading-none">37</p>
                  <p className="text-xs mt-1 opacity-80">Años de historia</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Contact */}
      <section
        id="contacto"
        className="py-28 md:py-36 bg-carb relative grain-dark overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="reveal-left">
              <span className="text-xs font-semibold tracking-[0.25em] uppercase text-terra mb-4 block">
                Visítanos
              </span>
              <h2 className="font-display text-5xl md:text-6xl text-manteca leading-[0.92] mb-8">
                LA CALLE
                <br />
                <span className="text-terra">TE ESPERA</span>
              </h2>

              <div className="space-y-6 mb-10">
                {[
                  {
                    color: "terra",
                    label: "Dirección",
                    lines: ["Av. Revolución 847, Col. San Ángel", "Ciudad de México, CDMX 01000"],
                    path: "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z",
                  },
                  {
                    color: "verde",
                    label: "Horario",
                    lines: ["Lunes a Domingo", "9:00 AM — 11:00 PM"],
                    path: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
                  },
                  {
                    color: "oro",
                    label: "Teléfono",
                    lines: ["+52 55 1234 5678", "Ordénanos por WhatsApp"],
                    path: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z",
                  },
                ].map((c) => (
                  <div key={c.label} className="flex items-start gap-4">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{
                        background: `color-mix(in oklch, var(--${c.color}) 18%, transparent)`,
                      }}
                    >
                      <svg
                        className={`w-5 h-5 text-${c.color}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        viewBox="0 0 24 24"
                      >
                        {c.path.split(" M").map((d, i) => (
                          <path
                            key={i}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d={(i === 0 ? "" : "M") + d}
                          />
                        ))}
                      </svg>
                    </div>
                    <div>
                      <p className="text-manteca font-semibold text-sm mb-1">{c.label}</p>
                      <p className="text-manteca/60 text-sm leading-relaxed font-light">
                        {c.lines[0]}
                        <br />
                        {c.lines[1]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href="https://maps.app.goo.gl/yDubSz1hSt9jVSzaA?g_st=ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary bg-terra text-manteca px-8 py-3.5 rounded-full text-sm font-semibold hover:bg-salsa transition-all duration-300 inline-flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                  </svg>
                  Cómo llegar
                </a>
                <a
                  href="#"
                  className="px-8 py-3.5 rounded-full text-sm font-semibold text-manteca border border-manteca/30 hover:border-manteca transition-all duration-300 inline-flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654z" />
                  </svg>
                  WhatsApp
                </a>
              </div>
            </div>

            <div className="reveal-right">
              <div className="relative">
                <div className="rounded-[2rem] overflow-hidden shadow-2xl">
                  <iframe
                    src="https://maps.google.com/maps?q=Av.%20Revoluci%C3%B3n%20847,%20San%20Angel,%20Ciudad%20de%20Mexico&t=&z=15&ie=UTF8&iwloc=&output=embed"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full aspect-[4/5]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-carb border-t border-manteca/10 py-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid md:grid-cols-4 gap-10 mb-14">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 bg-terra rounded-full flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-manteca"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path d="M4 12h16M4 12l4-4m-4 4l4 4" />
                  </svg>
                </div>
                <span className="font-display text-2xl tracking-wide text-manteca leading-none">
                  EL SAZÓN
                </span>
              </div>
              <p className="text-manteca/50 text-sm leading-relaxed max-w-sm font-light">
                Burritos, tacos y tortas hechos con amor desde 1987. La calle nos enseñó que lo
                mejor no necesita ser complicado. Solo buenos ingredientes, buena mano, y buen
                sazón.
              </p>
            </div>
            <div>
              <p className="font-display text-lg text-manteca mb-5">Menú</p>
              <ul className="space-y-3">
                {["Burritos", "Tacos", "Tortas", "Gorditas"].map((x) => (
                  <li key={x}>
                    <a
                      href="#menu"
                      className="text-manteca/50 text-sm hover:text-terra transition-colors duration-200 font-light"
                    >
                      {x}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-display text-lg text-manteca mb-5">Nosotros</p>
              <ul className="space-y-3">
                {[
                  ["Nuestra Historia", "#historia"],
                  ["La Experiencia", "#experiencia"],
                  ["Ubicación", "#contacto"],
                  ["Catering", "#"],
                  ["Franquicias", "#"],
                ].map(([l, h]) => (
                  <li key={l}>
                    <a
                      href={h}
                      className="text-manteca/50 text-sm hover:text-terra transition-colors duration-200 font-light"
                    >
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-manteca/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-manteca/40 text-xs font-light">
              © {new Date().getFullYear()} El Sazón Callejero. Todos los derechos reservados.
            </p>
            <div className="flex items-center gap-6 text-manteca/50">
              <a href="#" aria-label="Twitter" className="hover:text-terra transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z" />
                </svg>
              </a>
              <a href="#" aria-label="Instagram" className="hover:text-terra transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a href="#" aria-label="YouTube" className="hover:text-terra transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
      {/* Floating cart button */}
      {cartCount > 0 && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 text-white px-6 py-3.5 rounded-full shadow-[0_8px_30px_rgba(234,88,12,0.5)] flex items-center gap-3 font-bold text-sm hover:scale-105 active:scale-95 transition-all cursor-pointer border border-orange-400/40"
        >
          <span className="text-lg">🛒</span>
          <span>Ver orden ({cartCount})</span>
          <span className="bg-black/30 px-2.5 py-1 rounded-full text-xs font-black">
            ${cartItems.reduce((s, i) => s + i.price * i.qty, 0)}
          </span>
        </button>
      )}
    </div>
  );
}
