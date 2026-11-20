import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import {
  type Order,
  type DeliveryInfo,
  TABLE_TOKENS,
  resolveTableInfo,
  createOrder,
  subscribeToOrders,
} from "../lib/orders-store";
import { getAdminMenuItems, getAdminConfig, type AdminMenuItem } from "../lib/admin-store";
import { CartDrawer, type CartItem } from "../components/CartDrawer";
import { OrderTrackingModal } from "../components/OrderTrackingModal";
import { HeroCarousel } from "../components/HeroCarousel";

export const Route = createFileRoute("/")({
  component: Home,
});

const MARQUEE_ITEMS = [
  "BURRITOS BIEN RICOS",
  "TACOS DE ASADA AL CARBÓN",
  "TORTAS CUBANAS",
  "QUESABIRRIAS CON CONSOMÉ",
  "SALSAS DE MOLCAJETE",
  "TORTILLAS HECHAS A MANO",
];

const MENU_CATEGORIES = ["Todos", "Burritos", "Tortas", "Tacos"] as const;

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

function Home() {
  useReveal();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Cart state
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Menu items (synced with admin store in real time)
  const [menuItems, setMenuItems] = useState<AdminMenuItem[]>(getAdminMenuItems());
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");

  // Table token & active order tracking
  const [tableToken, setTableToken] = useState<string>("k3x9");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [trackingOpen, setTrackingOpen] = useState(false);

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

  // Read QR table token from URL (?t=m2a1)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const t = params.get("t");
      if (t) {
        setTableToken(t);
      }
    }
  }, []);

  // Listen to live kitchen status updates for active order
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

  // Track scroll position for navbar & top progress line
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

  // Cart operations
  const addToCart = useCallback((item: Omit<CartItem, "qty">) => {
    setCartItems((prev) => {
      const exists = prev.find((i) => i.id === item.id);
      if (exists) return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { ...item, qty: 1 }];
    });
    setCartOpen(true);
  }, []);

  const incrementQty = useCallback((id: string) => {
    setCartItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i)));
  }, []);

  const decrementQty = useCallback((id: string) => {
    setCartItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (!item) return prev;
      if (item.qty <= 1) return prev.filter((i) => i.id !== id);
      return prev.map((i) => (i.id === id ? { ...i, qty: i.qty - 1 } : i));
    });
  }, []);

  const deleteItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);

  // Send Order Flow: 1) Save to KDS -> 2) Open WhatsApp -> 3) Open Tracking Stepper
  const handleCheckout = (
    notes: string,
    deliveryInfo?: DeliveryInfo,
    orderType: "mesa" | "llevar" | "domicilio" = "mesa"
  ) => {
    if (cartItems.length === 0) return;
    const currentTable = resolveTableInfo(tableToken);
    const order = createOrder(tableToken, cartItems, notes, deliveryInfo, orderType);

    setActiveOrder(order);
    setCartItems([]);
    setCartOpen(false);
    setTrackingOpen(true);

    const config = getAdminConfig();
    const cleanPhone = (config.whatsapp || "525512345678").replace(/[^0-9]/g, "");

    let whatsappText = "";
    if (orderType === "domicilio" && deliveryInfo) {
      const gpsLink = deliveryInfo.gpsLocation
        ? `https://www.google.com/maps?q=${deliveryInfo.gpsLocation.lat},${deliveryInfo.gpsLocation.lng}`
        : null;

      whatsappText =
        `🌮 *NUEVO PEDIDO A DOMICILIO #${order.orderNumber}*\n` +
        `👤 *Cliente:* ${deliveryInfo.customerName}\n` +
        `📞 *Teléfono:* ${deliveryInfo.phone}\n` +
        `📍 *Dirección:* ${deliveryInfo.calle} #${deliveryInfo.numero}, Col. ${deliveryInfo.colonia || "S/C"}\n` +
        (deliveryInfo.entreCalles ? `🧭 *Entre calles:* ${deliveryInfo.entreCalles}\n` : "") +
        (deliveryInfo.referencias ? `🏠 *Referencias:* ${deliveryInfo.referencias}\n` : "") +
        (gpsLink ? `🗺️ *Ubicación GPS:* ${gpsLink}\n` : "") +
        `\n*Platillos:* \n` +
        cartItems.map((i) => `• ${i.qty}× ${i.name} — $${i.price * i.qty}`).join("\n") +
        (notes ? `\n\n📝 *Nota cocina:* ${notes}` : "") +
        `\n\n💵 *Método de pago:* ${deliveryInfo.paymentMethod === "efectivo" ? "Efectivo" : "Transferencia"}` +
        (deliveryInfo.cashChangeFor ? ` (${deliveryInfo.cashChangeFor})` : "") +
        `\n💰 *TOTAL A PAGAR:* $${order.total}`;
    } else if (orderType === "llevar") {
      whatsappText =
        `🌮 *NUEVO PEDIDO PARA LLEVAR #${order.orderNumber}*\n` +
        `👤 *Cliente:* ${deliveryInfo?.customerName || "Cliente"}\n` +
        `📞 *Teléfono:* ${deliveryInfo?.phone || "N/A"}\n\n` +
        `*Platillos:* \n` +
        cartItems.map((i) => `• ${i.qty}× ${i.name} — $${i.price * i.qty}`).join("\n") +
        (notes ? `\n\n📝 *Nota cocina:* ${notes}` : "") +
        `\n\n💰 *Total:* $${order.total}`;
    } else {
      whatsappText =
        `🌮 *NUEVO PEDIDO EN MESA #${order.orderNumber}*\n` +
        `📍 *${currentTable.tableName}* (Zona ${currentTable.zone})\n\n` +
        cartItems.map((i) => `• ${i.qty}× ${i.name} — $${i.price * i.qty}`).join("\n") +
        (notes ? `\n\n📝 *Nota:* ${notes}` : "") +
        `\n\n*Total:* $${order.total}`;
    }

    const whatsappMsg = encodeURIComponent(whatsappText);
    window.open(`https://wa.me/${cleanPhone}?text=${whatsappMsg}`, "_blank");
  };

  const currentTableInfo = resolveTableInfo(tableToken);

  const filteredMenuItems =
    selectedCategory === "Todos"
      ? menuItems
      : menuItems.filter((item) => item.category === selectedCategory);

  return (
    <div className="bg-manteca text-carb overflow-x-hidden min-h-screen">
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
        <OrderTrackingModal order={activeOrder} onClose={() => setTrackingOpen(false)} />
      )}

      {/* Top scroll progress line */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-[100] bg-transparent">
        <div className="h-full bg-terra origin-left" style={{ transform: `scaleX(${progress})` }} />
      </div>

      {/* ── NAVIGATION BAR ─────────────────────────────────────────────────── */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled ? "nav-scrolled bg-manteca/95 backdrop-blur-md shadow-sm" : ""
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="flex items-center justify-between h-[72px]">
            {/* Logo */}
            <a href="#" className="flex items-center gap-3 group">
              <div className="w-9 h-9 bg-terra rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 shadow-sm">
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
                TACOS EL PATRÓN
              </span>
            </a>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              {[
                ["Menú", "#menu"],
                ["Visítanos", "#contacto"],
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  className="text-sm font-semibold text-carb/80 hover:text-terra transition-colors relative group"
                >
                  {label}
                  <span className="absolute -bottom-1 left-0 w-0 h-[1.5px] bg-terra transition-all duration-300 group-hover:w-full" />
                </a>
              ))}
            </div>

            {/* Top Bar Actions & Table Selector */}
            <div className="flex items-center gap-3">
              {/* Table QR Token Selector */}
              <div className="hidden sm:flex items-center gap-1.5 bg-[#1a120c] border border-[#2d1e15] rounded-full px-3 py-1.5 text-xs text-white shadow-inner">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold">📍 {currentTableInfo.tableName}</span>
                <span className="text-[11px] text-stone-400">({currentTableInfo.zone})</span>
                <select
                  value={tableToken}
                  onChange={(e) => setTableToken(e.target.value)}
                  className="bg-transparent text-stone-400 hover:text-white text-xs ml-1 outline-none cursor-pointer"
                  title="Cambiar QR de mesa para probar el sistema"
                >
                  <option value="k3x9" className="bg-stone-900 text-white">
                    Mesa 5 (Interior)
                  </option>
                  <option value="m2a1" className="bg-stone-900 text-white">
                    Mesa 1 (Terraza)
                  </option>
                  <option value="b4c8" className="bg-stone-900 text-white">
                    Mesa 8 (Barra)
                  </option>
                  <option value="t7p2" className="bg-stone-900 text-white">
                    Mesa 12 (Jardín)
                  </option>
                  <option value="llevar" className="bg-stone-900 text-white">
                    Para Llevar
                  </option>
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

              {/* Link to Kitchen Display System */}
              <Link
                to="/cocina"
                target="_blank"
                className="hidden lg:flex px-3.5 py-1.5 rounded-full border border-orange-500/40 bg-orange-600/10 text-orange-600 hover:bg-orange-600 hover:text-white text-xs font-bold transition-all items-center gap-1.5"
                title="Abrir pantalla de cocina KDS en pestaña nueva"
              >
                <span>👨‍🍳</span> Cocina KDS ↗
              </Link>

              {/* Link to Admin Panel */}
              <Link
                to="/admin"
                target="_blank"
                className="hidden xl:flex px-3.5 py-1.5 rounded-full border border-amber-600/40 bg-amber-600/10 text-amber-700 hover:bg-amber-600 hover:text-white text-xs font-bold transition-all items-center gap-1.5"
                title="Abrir panel de administración"
              >
                <span>👑</span> Admin ↗
              </Link>

              {/* Cart Button */}
              <button
                onClick={() => setCartOpen(true)}
                className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors cursor-pointer"
                aria-label="Abrir carrito"
              >
                <svg className="w-5 h-5 text-carb" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-terra text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center shadow-sm">
                    {cartCount}
                  </span>
                )}
              </button>

              {/* Mobile Hamburger */}
              <button
                onClick={() => setMobileOpen(true)}
                className="w-10 h-10 flex md:hidden items-center justify-center rounded-full hover:bg-black/5 transition-colors cursor-pointer"
                aria-label="Abrir menú móvil"
              >
                <svg className="w-6 h-6 text-carb" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* ── MOBILE DRAWER ──────────────────────────────────────────────────── */}
      <div
        className={`fixed inset-0 z-[60] bg-manteca flex flex-col transition-transform duration-300 ${
          mobileOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 h-[72px] border-b border-carb/10">
          <span className="font-display text-2xl tracking-wide text-carb">TACOS EL PATRÓN</span>
          <button
            onClick={() => setMobileOpen(false)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors cursor-pointer"
            aria-label="Cerrar menú"
          >
            <svg className="w-6 h-6 text-carb" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 flex flex-col justify-center px-10 gap-6">
          <a
            href="#menu"
            onClick={() => setMobileOpen(false)}
            className="font-display text-4xl text-carb hover:text-terra transition-colors"
          >
            MENÚ
          </a>
          <a
            href="#contacto"
            onClick={() => setMobileOpen(false)}
            className="font-display text-4xl text-carb hover:text-terra transition-colors"
          >
            VISÍTANOS
          </a>
          <Link
            to="/cocina"
            onClick={() => setMobileOpen(false)}
            className="font-display text-3xl text-orange-600 hover:text-orange-700 transition-colors flex items-center gap-2"
          >
            👨‍🍳 COCINA KDS
          </Link>
          <Link
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className="font-display text-3xl text-amber-700 hover:text-amber-800 transition-colors flex items-center gap-2"
          >
            👑 PANEL ADMIN
          </Link>
        </div>
        <div className="px-10 pb-12 border-t border-carb/10 pt-6">
          <p className="text-sm text-carb/70 font-medium">Av. Revolución 847, CDMX</p>
          <p className="text-xs text-carb/50 mt-1">Lun — Dom · 9am a 11pm</p>
        </div>
      </div>

      {/* ── FULLSCREEN PREMIUM HERO ────────────────────────────────────────── */}
      <section className="relative h-screen w-full flex items-center justify-center overflow-hidden bg-carb">
        <HeroCarousel />
        <div className="absolute inset-0 bg-carb/65 z-10" />

        <div className="relative z-20 w-full max-w-7xl mx-auto px-6 lg:px-10 flex flex-col items-center text-center">
          <div className="flex items-center gap-4 mb-6">
            <span className="w-12 h-[1px] bg-terra" />
            <span className="text-xs md:text-sm font-semibold tracking-[0.3em] uppercase text-terra">
              La Nueva Tradición Mexicana
            </span>
            <span className="w-12 h-[1px] bg-terra" />
          </div>

          <h1 className="font-display text-[clamp(3.5rem,10vw,8.5rem)] leading-[0.88] text-manteca mb-8">
            TACOS
            <br />
            <span className="text-terra italic">EL PATRÓN</span>
          </h1>

          <p className="text-manteca/85 text-base md:text-2xl leading-relaxed max-w-3xl mb-10 font-light">
            Burritos gigantes, tortas de alta gama y tacos al comal con recetas tradicionales, fuego y pasión auténtica.
          </p>

          <div className="flex flex-wrap justify-center items-center gap-4 sm:gap-6">
            <a
              href="#menu"
              className="bg-terra text-manteca px-9 py-4 rounded-full text-sm font-bold hover:bg-salsa transition-all duration-300 inline-flex items-center gap-3 shadow-lg hover:scale-105 active:scale-95"
            >
              Descubrir Menú
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
            <a
              href="#contacto"
              className="px-9 py-4 rounded-full text-sm font-bold text-manteca border border-manteca/30 hover:border-terra hover:text-terra transition-all duration-300"
            >
              Visítanos y Horarios
            </a>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.2em] text-manteca/60 font-medium">
            Desliza para ver el menú
          </span>
          <div className="w-[1px] h-10 bg-gradient-to-b from-terra to-transparent" />
        </div>
      </section>

      {/* ── MARQUEE TICKER ─────────────────────────────────────────────────── */}
      <section className="bg-carb py-4 border-y border-stone-800/80 overflow-hidden">
        <div className="flex whitespace-nowrap">
          <div className="marquee-track flex items-center gap-8 pr-8">
            {Array.from({ length: 2 }).flatMap((_, i) =>
              MARQUEE_ITEMS.map((item, j) => (
                <span key={`${i}-${j}`} className="flex items-center gap-8">
                  <span className="font-display text-xl md:text-2xl text-manteca/90 tracking-wider">
                    {item}
                  </span>
                  <span className="text-terra text-sm">◆</span>
                </span>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ── PHILOSOPHY ─────────────────────────────────────────────────────── */}
      <section className="py-24 md:py-32 bg-manteca relative overflow-hidden">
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
                  <p className="text-xs text-manteca/60 mt-1 uppercase tracking-wider font-medium">
                    Hecho a mano
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 lg:col-start-7">
              <div className="reveal">
                <span className="text-xs font-semibold tracking-[0.25em] uppercase text-terra mb-3 block">
                  Nuestra Filosofía
                </span>
                <h2 className="font-display text-4xl md:text-6xl text-carb leading-[0.92] mb-6">
                  Sabor que
                  <br />
                  <span className="text-terra italic font-serif text-4xl md:text-6xl">
                    se siente
                  </span>
                </h2>
              </div>
              <p className="reveal reveal-delay-1 text-carb/70 text-base md:text-lg leading-relaxed mb-6 font-light">
                Cada tortilla se presiona a mano en el momento. La carne de res y pastor se marina con recetas tradicionales durante 24 horas antes de tocar el comal de leña. No hay atajos, solo ingredientes frescos del día.
              </p>
              <p className="reveal reveal-delay-2 text-carb/70 text-base md:text-lg leading-relaxed mb-8 font-light">
                Nuestras salsas se muelen diariamente en molcajetes de piedra volcánica: habanero tatemado, salsa verde de aguacate hass y chile de árbol tostado con especias del Patrón.
              </p>
              <div className="reveal reveal-delay-3 grid grid-cols-2 gap-6">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-orange-600/10 text-orange-600 flex items-center justify-center flex-shrink-0 text-xl font-bold">
                    🌽
                  </div>
                  <div>
                    <p className="font-bold text-carb text-sm mb-0.5">Tortilla Nixtamalizada</p>
                    <p className="text-xs text-carb/60 leading-relaxed font-light">
                      Masa fresca cocida con receta ancestral para aroma inigualable.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center flex-shrink-0 text-xl font-bold">
                    🔥
                  </div>
                  <div>
                    <p className="font-bold text-carb text-sm mb-0.5">Marinado de 24 Horas</p>
                    <p className="text-xs text-carb/60 leading-relaxed font-light">
                      Carne suave, jugosa y sazonada con achiote y cítricos naturales.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── REAL DARK MENU SECTION MATCHING USER'S SCREENSHOT ──────────────── */}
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
              Preparado al comal con recetas caseras, carnes frescas y el toque especial de la casa.
            </p>
          </div>

          {/* Categories Filter Tabs (Centered matching screenshot) */}
          <div className="flex items-center justify-center gap-3 mb-14 flex-wrap">
            {MENU_CATEGORIES.map((cat) => {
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
                      <span>{isAgotado ? "⚠️" : "+"}</span>
                      {isAgotado ? "Agotado por hoy" : "Agregar al carrito"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CONTACT & LOCATION SECTION ─────────────────────────────────────── */}
      <section id="contacto" className="py-24 md:py-32 bg-carb relative grain-dark overflow-hidden">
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
                    icon: "📍",
                  },
                  {
                    color: "verde",
                    label: "Horario",
                    lines: ["Lunes a Domingo", "9:00 AM — 11:00 PM"],
                    icon: "⏰",
                  },
                  {
                    color: "oro",
                    label: "Teléfono y Pedidos",
                    lines: ["+52 55 1234 5678", "WhatsApp directo de comensales"],
                    icon: "📱",
                  },
                ].map((c) => (
                  <div key={c.label} className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-stone-800/80 border border-stone-700/60 flex items-center justify-center flex-shrink-0 text-xl">
                      {c.icon}
                    </div>
                    <div>
                      <p className="text-manteca font-semibold text-sm mb-0.5">{c.label}</p>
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
                  className="bg-terra text-manteca px-8 py-3.5 rounded-full text-sm font-semibold hover:bg-salsa transition-all duration-300 inline-flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <span>📍</span> Cómo llegar en Google Maps
                </a>
                <a
                  href="https://wa.me/525512345678?text=Hola%20quiero%20hacer%20un%20pedido"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-8 py-3.5 rounded-full text-sm font-semibold text-manteca border border-manteca/30 hover:border-manteca transition-all duration-300 inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>💬</span> WhatsApp
                </a>
              </div>
            </div>

            <div className="reveal-right">
              <div className="rounded-[2rem] overflow-hidden shadow-2xl border border-stone-800">
                <iframe
                  src="https://maps.google.com/maps?q=Av.%20Revoluci%C3%B3n%20847,%20San%20Angel,%20Ciudad%20de%20Mexico&t=&z=15&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full aspect-[4/3] md:aspect-[4/5]"
                  title="Ubicación El Patrón en Google Maps"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────── */}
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
                  TACOS EL PATRÓN
                </span>
              </div>
              <p className="text-manteca/50 text-sm leading-relaxed max-w-sm font-light">
                Burritos, tacos y tortas hechos con pasión tradicional. La calle nos enseñó que lo mejor no necesita ser complicado: buenos ingredientes, buena mano y buen sazón.
              </p>
            </div>
            <div>
              <p className="font-display text-lg text-manteca mb-4">Menú Rápido</p>
              <ul className="space-y-2.5">
                {MENU_CATEGORIES.map((cat) => (
                  <li key={cat}>
                    <button
                      onClick={() => {
                        setSelectedCategory(cat);
                        document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="text-manteca/50 text-sm hover:text-terra transition-colors font-light cursor-pointer text-left"
                    >
                      {cat}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-display text-lg text-manteca mb-4">Accesos de Sistema</p>
              <ul className="space-y-2.5">
                <li>
                  <Link
                    to="/cocina"
                    className="text-orange-400 text-sm hover:text-orange-300 transition-colors font-semibold flex items-center gap-1.5"
                  >
                    <span>👨‍🍳</span> Pantalla de Cocina (KDS)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin"
                    className="text-amber-400 text-sm hover:text-amber-300 transition-colors font-semibold flex items-center gap-1.5"
                  >
                    <span>👑</span> Panel Administrativo
                  </Link>
                </li>
                <li>
                  <a
                    href="#contacto"
                    className="text-manteca/50 text-sm hover:text-terra transition-colors font-light"
                  >
                    📍 Ubicación y Horarios
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-manteca/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-manteca/40 text-xs font-light">
              © {new Date().getFullYear()} Tacos El Patrón. Todos los derechos reservados.
            </p>
            <div className="flex items-center gap-6 text-manteca/50 text-xs font-light">
              <span>SaaS para Restaurantes · Sistema QR & Cocina KDS</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Bottom Cart Bar (When user has items in cart) */}
      {cartCount > 0 && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 text-white px-6 py-3.5 rounded-full shadow-[0_8px_30px_rgba(234,88,12,0.5)] flex items-center gap-3 font-bold text-sm hover:scale-105 active:scale-95 transition-all cursor-pointer border border-orange-400/40"
        >
          <span className="text-lg">🛒</span>
          <span>Ver orden ({cartCount})</span>
          <span className="bg-black/30 px-2.5 py-1 rounded-full text-xs font-black">
            ${cartTotal}
          </span>
        </button>
      )}
    </div>
  );
}
