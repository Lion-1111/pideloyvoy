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
import {
  getAdminMenuItems,
  getAdminConfig,
  type AdminMenuItem,
  type RestaurantConfig,
  type ExtraOption,
} from "../lib/admin-store";
import { CartDrawer, type CartItem } from "../components/CartDrawer";
import { OrderTrackingModal } from "../components/OrderTrackingModal";
import { PortadaFondo, PortadaFrase, PortadaLogo, TemaToggle } from "../components/Portada";
import { DishOrbitCarousel, type Dish } from "../components/DishOrbitCarousel"; import { RewardsSection } from "../components/RewardsSection";
import { ItemExtrasModal } from "../components/ItemExtrasModal"; import { Bike, BookOpen, ChefHat, Clock, Crown, Diamond, Flame, MapPin, ShoppingCart, Star } from "lucide-react";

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

const MENU_CATEGORIES = ["Todos", "Burritos", "Tortas", "Tacos", "Bebidas", "Postres"] as const;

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
      { threshold: 0.02, rootMargin: "0px 0px -20px 0px" }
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
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Restaurant config (nombre, logo, redes, horarios, delivery)
  const [config, setConfig] = useState<RestaurantConfig>(getAdminConfig());

  // Table token & active order tracking
  const [tableToken, setTableToken] = useState<string>("k3x9");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [trackingOpen, setTrackingOpen] = useState(false);

  // Extras modal state
  const [extrasModalOpen, setExtrasModalOpen] = useState(false);
  const [selectedItemForExtras, setSelectedItemForExtras] = useState<{
    id: string;
    name: string;
    price: number;
    img: string;
    extras: ExtraOption[];
  } | null>(null);

  // Sync menu when updated by Admin Panel (same tab & cross-tab)
  useEffect(() => {
    setMenuItems(getAdminMenuItems());
    const handleMenuUpdated = (e: Event) => {
      const ce = e as CustomEvent<AdminMenuItem[]>;
      if (ce.detail) setMenuItems(ce.detail);
      else setMenuItems(getAdminMenuItems());
    };
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "patron_admin_menu_v1") {
        setMenuItems(getAdminMenuItems());
      }
    };
    window.addEventListener("patron:menu-updated", handleMenuUpdated);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("patron:menu-updated", handleMenuUpdated);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Sync restaurant config when updated by Admin Panel (same tab & cross-tab)
  useEffect(() => {
    const handleConfigUpdated = (e: Event) => {
      const ce = e as CustomEvent<RestaurantConfig>;
      setConfig(ce.detail ?? getAdminConfig());
    };
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "patron_admin_config_v1") {
        setConfig(getAdminConfig());
      }
    };
    window.addEventListener("patron:config-updated", handleConfigUpdated);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("patron:config-updated", handleConfigUpdated);
      window.removeEventListener("storage", handleStorage);
    };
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
      const exists = prev.find((i) => i.id === item.id && JSON.stringify(i.selectedExtras) === JSON.stringify(item.selectedExtras));
      if (exists) return prev.map((i) => (i.id === item.id && JSON.stringify(i.selectedExtras) === JSON.stringify(item.selectedExtras) ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { ...item, qty: 1 }];
    });
    setCartOpen(true);
  }, []);

  const handleAddToCartWithExtras = useCallback((item: AdminMenuItem) => {
    if (item.extras && item.extras.length > 0) {
      setSelectedItemForExtras({
        id: item.id,
        name: item.name,
        price: item.price,
        img: item.img,
        extras: item.extras,
      });
      setExtrasModalOpen(true);
    } else {
      addToCart({
        id: item.id,
        name: item.name,
        price: item.price,
        img: item.img,
      });
    }
  }, [addToCart]);

  const incrementQty = useCallback((item: CartItem) => {
    setCartItems((prev) => prev.map((i) => (i.id === item.id && JSON.stringify(i.selectedExtras) === JSON.stringify(item.selectedExtras) ? { ...i, qty: i.qty + 1 } : i)));
  }, []);

  const decrementQty = useCallback((item: CartItem) => {
    setCartItems((prev) => {
      const target = prev.find((i) => i.id === item.id && JSON.stringify(i.selectedExtras) === JSON.stringify(item.selectedExtras));
      if (!target) return prev;
      if (target.qty <= 1) return prev.filter((i) => i.id !== item.id || JSON.stringify(i.selectedExtras) !== JSON.stringify(item.selectedExtras));
      return prev.map((i) => (i.id === item.id && JSON.stringify(i.selectedExtras) === JSON.stringify(item.selectedExtras) ? { ...i, qty: i.qty - 1 } : i));
    });
  }, []);

  const deleteItem = useCallback((item: CartItem) => {
    setCartItems((prev) => prev.filter((i) => i.id !== item.id || JSON.stringify(i.selectedExtras) !== JSON.stringify(item.selectedExtras)));
  }, []);

  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cartItems.reduce((s, i) => {
    let itemPrice = i.price;
    if (i.selectedExtras) {
      i.selectedExtras.forEach((extra) => {
        if (extra.priceMod) itemPrice += extra.priceMod;
      });
    }
    return s + itemPrice * i.qty;
  }, 0);

  // Send Order Flow: 1) Save to KDS -> 2) Open WhatsApp -> 3) Open Tracking Stepper
  const handleCheckout = (
    notes: string,
    deliveryInfo?: DeliveryInfo,
    orderType: "mesa" | "llevar" | "domicilio" = "mesa"
  ) => {
    if (cartItems.length === 0) return;
    const currentTable = resolveTableInfo(tableToken);
    const cfg = getAdminConfig();
    const zoneFee = deliveryInfo?.deliveryZone
      ? cfg.deliveryZones?.find((z) => z.name === deliveryInfo.deliveryZone)?.fee
      : undefined;
    const fee = orderType === "domicilio" ? (zoneFee ?? cfg.deliveryFee ?? 25) : 0;
    const order = createOrder(tableToken, cartItems, notes, deliveryInfo, orderType, "rest-1", fee);

    setActiveOrder(order);
    setCartItems([]);
    setCartOpen(false);
    setTrackingOpen(true);

    const config = getAdminConfig();
    const cleanPhone = (config.whatsapp || "525512345678").replace(/[^0-9]/g, "");
    const paymentLabels: Record<string, string> = {
      efectivo: "Efectivo",
      transferencia: "Transferencia",
      tarjeta: "Tarjeta",
    };

    let whatsappText = "";
    if (orderType === "domicilio" && deliveryInfo) {
      const gpsLink = deliveryInfo.gpsLocation
        ? `https://www.google.com/maps?q=${deliveryInfo.gpsLocation.lat},${deliveryInfo.gpsLocation.lng}`
        : null;

      whatsappText =
        `*NUEVO PEDIDO A DOMICILIO #${order.orderNumber}*\n` +
        `*Cliente:* ${deliveryInfo.customerName}\n` +
        `*Teléfono:* ${deliveryInfo.phone}\n` +
        `*Dirección:* ${deliveryInfo.calle} #${deliveryInfo.numero}, Col. ${deliveryInfo.colonia || "S/C"}\n` +
        (deliveryInfo.deliveryZone ? `*Zona:* ${deliveryInfo.deliveryZone}\n` : "") +
        (deliveryInfo.entreCalles ? `*Entre calles:* ${deliveryInfo.entreCalles}\n` : "") +
        (deliveryInfo.referencias ? `*Referencias:* ${deliveryInfo.referencias}\n` : "") +
        (gpsLink ? `*Ubicación GPS:* ${gpsLink}\n` : "") +
        `\n*Platillos:* \n` +
        cartItems.map((i) => `• ${i.qty}× ${i.name} — $${i.price * i.qty}`).join("\n") +
        (notes ? `\n\n*Nota cocina:* ${notes}` : "") +
        `\n\n*Método de pago:* ${paymentLabels[deliveryInfo.paymentMethod || "efectivo"] || "Efectivo"}` +
        (deliveryInfo.cashChangeFor ? ` (${deliveryInfo.cashChangeFor})` : "") +
        `\n*TOTAL A PAGAR:* $${order.total} (incluye envío)`;
    } else if (orderType === "llevar") {
      whatsappText =
        `*NUEVO PEDIDO PARA LLEVAR #${order.orderNumber}*\n` +
        `*Cliente:* ${deliveryInfo?.customerName || "Cliente"}\n` +
        `*Teléfono:* ${deliveryInfo?.phone || "N/A"}\n\n` +
        `*Platillos:* \n` +
        cartItems.map((i) => `• ${i.qty}× ${i.name} — $${i.price * i.qty}`).join("\n") +
        (notes ? `\n\n*Nota cocina:* ${notes}` : "") +
        `\n\n*Total:* $${order.total}`;
    } else {
      whatsappText =
        `*NUEVO PEDIDO EN MESA #${order.orderNumber}*\n` +
        `*${currentTable.tableName}* (Zona ${currentTable.zone})\n\n` +
        cartItems.map((i) => `• ${i.qty}× ${i.name} — $${i.price * i.qty}`).join("\n") +
        (notes ? `\n\n*Nota:* ${notes}` : "") +
        `\n\n*Total:* $${order.total}`;
    }

    const whatsappMsg = encodeURIComponent(whatsappText);
    window.open(`https://wa.me/${cleanPhone}?text=${whatsappMsg}`, "_blank");
  };

  const currentTableInfo = resolveTableInfo(tableToken);

  const filteredMenuItems = menuItems
    .filter((item) => {
      const matchesCategory = selectedCategory === "Todos" || item.category === selectedCategory;
      const matchesSearch =
        searchQuery === "" ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .filter((item) => item.available !== false);

  return (
    <div className="bg-manteca text-carb overflow-x-clip min-h-screen">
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

      {/* Item Extras Modal */}
      {selectedItemForExtras && (
        <ItemExtrasModal
          open={extrasModalOpen}
          onClose={() => {
            setExtrasModalOpen(false);
            setSelectedItemForExtras(null);
          }}
          itemName={selectedItemForExtras.name}
          itemPrice={selectedItemForExtras.price}
          extras={selectedItemForExtras.extras}
          onConfirm={(selectedExtras) => {
            let finalPrice = selectedItemForExtras.price;
            selectedExtras.forEach((extra) => {
              if (extra.priceMod) finalPrice += extra.priceMod;
            });
            addToCart({
              id: selectedItemForExtras.id,
              name: selectedItemForExtras.name,
              price: finalPrice,
              img: selectedItemForExtras.img,
              selectedExtras,
            });
          }}
        />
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
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-10">
          <div className="flex items-center justify-between h-[64px] md:h-[72px]">
            {/* Logo */}
            <a href="#" className="flex items-center gap-2 md:gap-3 group">
              {config.logo ? (
                <img
                  src={config.logo}
                  alt={config.name}
                  className="h-8 w-8 md:h-10 md:w-10 rounded-full object-cover border border-white/20"
                />
              ) : null}
              <span className="font-display text-xl md:text-2xl tracking-wide text-carb leading-none truncate max-w-[150px] sm:max-w-none">
                {(config.name || "TACOS EL PATRÓN").toUpperCase()}
              </span>
            </a>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              {[
                ["Menú", "#menu"],
                ["Recompensas", "#recompensas"], ["Visítanos", "#contacto"],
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

            {/* Top Bar Actions */}
            <div className="flex items-center gap-3">
              {/* Active Order Tracker */}
              {activeOrder && (
                <button
                  onClick={() => setTrackingOpen(true)}
                  className="px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold hover:bg-emerald-500 hover:text-black transition-all cursor-pointer"
                >
                  Orden #{activeOrder.orderNumber}
                </button>
              )}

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

              {/* Mobile Menu */}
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
          <span className="font-display text-2xl tracking-wide text-carb">
            {(config.name || "TACOS EL PATRÓN").toUpperCase()}
          </span>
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
            Menú
          </a>
          <a href="#recompensas" onClick={() => setMobileOpen(false)} className="font-display text-4xl text-carb hover:text-terra transition-colors">Recompensas</a> <a href="#contacto" onClick={() => setMobileOpen(false)} className="font-display text-4xl text-carb hover:text-terra transition-colors">Visítanos</a>
          <Link
            to="/login"
            onClick={() => setMobileOpen(false)}
            className="font-display text-3xl text-stone-400 hover:text-stone-300 transition-colors"
          >
            Acceso Staff
          </Link>
        </div>
        <div className="px-10 pb-12 border-t border-carb/10 pt-6">
          <p className="text-sm text-carb/70 font-medium">Av. Revolución 847, CDMX</p>
          <p className="text-xs text-carb/50 mt-1">Lun — Dom · 9am a 11pm</p>
        </div>
      </div>

      {/* ── FULLSCREEN PREMIUM HERO ────────────────────────────────────────── */}
      <section className="relative h-[62svh] min-h-[430px] max-h-[560px] md:h-[68svh] md:max-h-[640px] w-full flex flex-col items-center justify-center overflow-hidden bg-carb">
        <PortadaFondo fallback={config.heroImages?.[0]} /><TemaToggle />
        <div className="absolute inset-0 bg-carb/65 z-10" />

        <div className="relative z-20 w-full max-w-7xl mx-auto px-6 lg:px-10 flex flex-col items-center text-center">
          <div className="flex items-center gap-4 mb-4 md:mb-6">
            <span className="w-8 md:w-12 h-[1px] bg-terra" />
            <span className="text-[10px] md:text-sm font-semibold tracking-[0.2em] md:tracking-[0.3em] uppercase text-terra">
              La Nueva Tradición Mexicana
            </span>
            <span className="w-8 md:w-12 h-[1px] bg-terra" />
          </div>

          <PortadaLogo fallback={config.logo} /><h1 className="font-display text-[clamp(2.2rem,9vw,5.5rem)] leading-[0.88] text-manteca mb-6 md:mb-8">
            TACOS
            <br />
            <span className="text-terra italic">EL PATRÓN</span>
          </h1>

          <p className="text-manteca/85 text-sm md:text-2xl leading-relaxed max-w-3xl mb-8 md:mb-10 font-light px-4 md:px-0">
            <PortadaFrase />
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 sm:gap-6 w-full max-w-xs sm:max-w-none">
            <a
              href="#menu"
              className="w-full sm:w-auto px-9 py-4 rounded-full text-sm font-bold text-manteca border border-manteca/30 hover:border-terra hover:text-terra transition-all duration-300 inline-flex items-center justify-center gap-3 shadow-lg hover:scale-105 active:scale-95"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" /> Ver menú
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
            <a
              href="#menu"
              className="w-full sm:w-auto bg-terra text-manteca px-9 py-4 rounded-full text-sm font-bold hover:bg-salsa transition-all duration-300 flex items-center justify-center"
            >
              <Bike className="h-5 w-5" aria-hidden="true" /> Pedir
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-medium text-manteca/90"><span className="inline-flex items-center gap-1.5"><Star className="h-4 w-4 fill-current" aria-hidden="true" /> 4.9</span><span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" /> Abierto hasta 23:00</span><span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden="true" /> Av. Revolución 847, CDMX</span></div> {/* Scroll Indicator */}
        <div className="hidden flex-col items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.2em] text-manteca/60 font-medium">
            Desliza para ver el menú
          </span>
          <div className="w-[1px] h-10 bg-gradient-to-b from-terra to-transparent" />
        </div>
      </section>

      {/* ── MARQUEE TICKER ─────────────────────────────────────────────────── */}
      <section className="bg-carb py-2 md:py-4 border-y border-stone-800/80 overflow-hidden">
        <div className="flex whitespace-nowrap">
          <div className="marquee-track flex items-center gap-8 pr-8">
            {Array.from({ length: 2 }).flatMap((_, i) =>
              MARQUEE_ITEMS.map((item, j) => (
                <span key={`${i}-${j}`} className="flex items-center gap-4 md:gap-8">
                  <span className="font-display text-lg md:text-2xl text-manteca/90 tracking-wider">
                    {item}
                  </span>
                  <span className="text-terra text-xs md:text-sm"><Diamond className="inline-block h-[0.7em] w-[0.7em] fill-current align-[0.1em]" aria-hidden="true" /></span>
                </span>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ── DISH ORBIT CAROUSEL (conectado al menú del Admin y Carrito) ──── */}
      {(() => {
        const showcaseItems = menuItems.filter((item) => item.available);
        return (
          <DishOrbitCarousel
            loop={false}
            className="[--color-background:#262626] [--color-foreground:#f5f5f5] [--color-muted-foreground:#a3a3a3] [--color-primary:#e05a2b]"
            dishes={showcaseItems.map((item, idx): Dish => {
              const words = item.name.trim().split(/\s+/);
              const title = words.length > 1 ? words.slice(0, -1).join(" ") : item.category;
              const subtitle = words.length > 1 ? words[words.length - 1] : item.name;
              const accents = ["#e05a2b", "#d97706", "#b45309", "#c2410c", "#ea580c", "#9a3412"];
              const ingredients =
                item.ingredients && item.ingredients.length > 0
                  ? item.ingredients
                  : item.desc
                      .split(/[,.]/)
                      .map((s) => s.trim())
                      .filter((s) => s.length > 2 && s.length < 36)
                      .slice(0, 6);
              return {
                title,
                subtitle,
                image: item.img,
                alt: item.name,
                eyebrow: item.badge ? `${item.badge} · ${item.category}` : `#${idx + 1} · ${item.category}`,
                label: item.name,
                rating: 4.9,
                price: item.price,
                chef: "Receta del Patrón",
                kitchen: "Tacos El Patrón · Comal de Leña",
                description: item.desc,
                likes: 85 + idx * 7,
                ingredients,
                accent: accents[idx % accents.length],
              };
            })}
            onOrder={(_, idx) => {
              const item = showcaseItems[idx];
              if (item) {
                handleAddToCartWithExtras(item);
              }
            }}
            onPlay={() => {
              document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        );
      })()}

      {/* ── REAL DARK MENU SECTION MATCHING USER'S SCREENSHOT ──────────────── */}
      <section id="menu" className="py-16 md:py-20 bg-[#0d0805] text-white relative overflow-x-clip">
        {/* Subtle orange ambient glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-orange-600/10 blur-[130px] pointer-events-none rounded-full" />

        <div className="max-w-7xl mx-auto px-6 lg:px-10 relative z-10">
          {/* Header Title */}
          <div className="text-center mb-8">
            <span className="text-xs font-bold tracking-[0.25em] uppercase text-orange-500 mb-2 block">
              Menú Tradicional
            </span>
            <h2 className="font-serif text-3xl md:text-5xl font-black text-white leading-tight mb-3">
              EL AUTÉNTICO SAZÓN
            </h2>
            <p className="text-stone-400 max-w-lg mx-auto text-sm md:text-base font-light">
              Preparado al comal con recetas caseras, carnes frescas y el toque especial de la casa.
            </p>
          </div>

          {/* Search Bar */}
          <div className="max-w-xl mx-auto mb-8">
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar platillos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-5 py-3.5 pl-12 rounded-2xl bg-[#18110b] border border-[#2b1c13] text-white placeholder-stone-500 focus:outline-none focus:border-orange-500/50 focus:ring-2 focus:ring-orange-500/20 transition-all text-sm"
              />
              <svg
                className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-500 hover:text-white transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Categories Filter Tabs (Centered matching screenshot) */}
          <div className="flex items-center md:justify-center gap-2 mb-10 overflow-x-auto pb-4 max-sm:sticky max-sm:top-16 max-sm:z-30 max-sm:bg-[#0d0805]/95 max-sm:backdrop-blur-md max-sm:pt-3 max-sm:mb-6 md:pb-0 px-4 -mx-6 md:mx-0 md:px-0 md:flex-wrap no-scrollbar">
            {MENU_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 cursor-pointer whitespace-nowrap ${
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

          {/* Results count */}
          {searchQuery && (
            <div className="text-center mb-6">
              <p className="text-stone-400 text-sm">
                {filteredMenuItems.length} {filteredMenuItems.length === 1 ? "resultado" : "resultados"} para "{searchQuery}"
              </p>
            </div>
          )}

          {/* Empty state */}
          {filteredMenuItems.length === 0 && (
            <div className="text-center py-16">
              <p className="text-stone-400 text-lg">No se encontraron platillos</p>
              <p className="text-stone-500 text-sm mt-2">Intenta con otra búsqueda o categoría</p>
            </div>
          )}

          {/* Menu Grid (3 Columns matching screenshot) */}
          {filteredMenuItems.length > 0 && (
            <div className="grid max-sm:grid-cols-2 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 max-sm:gap-3 gap-5 lg:gap-6 max-sm:pb-20">
            {filteredMenuItems.map((item, idx) => {
              const isAgotado = item.available === false;
              const isPopular = (item.badge ?? "").includes("EL FAVORITO") || item.badge === "EL MÁS PEDIDO";
              return (
                <div
                  key={item.id}
                  className={`group bg-[#160f0a] rounded-3xl overflow-hidden border shadow-2xl transition-all duration-300 flex flex-col ${
                    isAgotado
                      ? "border-red-950/40 opacity-50 grayscale-[0.4]"
                      : "border-[#271911] hover:border-orange-500/50 hover:-translate-y-1.5 hover:shadow-[0_20px_40px_-15px_rgba(234,88,12,0.3)]"
                  }`}
                >
                  {/* Image Wrap */}
                  <div className="relative max-sm:aspect-[4/3] aspect-[16/11] w-full overflow-hidden bg-black/40">
                    <img
                      src={item.img}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#160f0a] via-transparent to-black/20 pointer-events-none" />
                    
                    {/* Badges */}
                    <div className="absolute top-3 left-3 flex gap-2">
                      {isPopular && !isAgotado && (
                        <span className="bg-gradient-to-r from-orange-500 to-amber-600 text-white text-[10px] font-black tracking-wider uppercase px-3 py-1 rounded-full shadow-lg flex items-center gap-1">
                          <Flame className="mr-1 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Popular
                        </span>
                      )}
                      {item.badge && !isAgotado && !isPopular && (
                        <span className="bg-[#18110b]/90 backdrop-blur-sm text-white text-[10px] font-black tracking-wider uppercase px-3 py-1 rounded-full shadow-lg border border-white/10">
                          {item.badge.replace(/[\u{1F32E}\u{1F525}\u{2B50}]/gu, "")}
                        </span>
                      )}
                      {isAgotado && (
                        <span className="bg-red-600 text-white text-[10px] font-black tracking-wider uppercase px-3 py-1 rounded-full shadow-lg">
                          Agotado
                        </span>
                      )}
                    </div>

                    {/* Prep time badge */}
                    {!isAgotado && (
                      <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-1 rounded-full border border-white/10">
                        {idx % 3 === 0 ? "15-20 min" : idx % 3 === 1 ? "10-15 min" : "20-25 min"}
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="max-sm:p-3 p-4 flex flex-col flex-1 justify-between max-sm:gap-2 gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-serif max-sm:text-[15px] max-sm:leading-snug text-lg md:text-xl font-bold text-white tracking-tight leading-tight">
                          {item.name}
                        </h3>
                        <div className="flex flex-col items-end">
                          <span className="max-sm:text-base text-lg font-extrabold text-orange-500 tabular-nums">
                            ${item.price}
                          </span>
                          {isPopular && (
                            <span className="text-[10px] text-orange-400 font-medium"><Star className="mr-1 inline-block h-[1.1em] w-[1.1em] fill-current align-[-0.15em]" aria-hidden="true" /> {4.8 + (idx % 3) * 0.1}</span>
                          )}
                        </div>
                      </div>
                      <p className="max-sm:hidden text-stone-400 text-xs md:text-sm font-light leading-relaxed line-clamp-2">
                        {item.desc}
                      </p>
                    </div>

                    <button
                      disabled={isAgotado}
                      onClick={() => !isAgotado && handleAddToCartWithExtras(item)}
                      className={`w-full max-sm:py-2 py-3 max-sm:px-2 px-4 rounded-xl font-bold max-sm:text-xs text-sm tracking-wide transition-all flex items-center justify-center gap-2 ${
                        isAgotado
                          ? "bg-stone-800 text-stone-500 cursor-not-allowed border border-stone-700"
                          : "bg-gradient-to-r from-orange-500 via-orange-600 to-amber-700 hover:from-orange-400 hover:to-amber-500 text-white shadow-[0_4px_16px_rgba(234,88,12,0.35)] hover:shadow-[0_6px_24px_rgba(234,88,12,0.55)] active:scale-[0.98] cursor-pointer"
                      }`}
                    >
                      {isAgotado ? "Agotado por hoy" : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          Agregar al carrito
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      </section>

      {/* ── CONTACT & LOCATION SECTION ─────────────────────────────────────── */}
      <RewardsSection /> <section id="contacto" className="py-16 md:py-24 bg-carb relative grain-dark overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="reveal-left">
              <span className="text-xs font-semibold tracking-[0.25em] uppercase text-terra mb-4 block">
                Visítanos
              </span>
              <h2 className="font-display text-5xl md:text-7xl text-manteca leading-[0.92] mb-8">
                LA CALLE
                <br />
                <span className="text-terra">TE ESPERA</span>
              </h2>

              <div className="space-y-6 mb-10">
                <div className="space-y-4">
                  <p className="text-manteca font-semibold text-sm">Dirección</p>
                  <p className="text-manteca/60 text-sm leading-relaxed font-light">
                    {config.address || "Av. Revolución 847, Col. San Ángel"}
                    <br />
                    {config.city || "Ciudad de México, CDMX 01000"}
                  </p>
                </div>
                <div className="space-y-4">
                  <p className="text-manteca font-semibold text-sm">Horario</p>
                  <p className="text-manteca/60 text-sm leading-relaxed font-light">
                    {config.schedule || "Lunes a Domingo · 9:00 AM — 11:00 PM"}
                  </p>
                </div>
                <div className="space-y-4">
                  <p className="text-manteca font-semibold text-sm">Teléfono y Pedidos</p>
                  <p className="text-manteca/60 text-sm leading-relaxed font-light">
                    {config.phone || "+52 55 1234 5678"}
                    <br />
                    WhatsApp directo de comensales
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href="https://maps.app.goo.gl/yDubSz1hSt9jVSzaA?g_st=ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-terra text-manteca px-8 py-3.5 rounded-full text-sm font-semibold hover:bg-salsa transition-all duration-300 inline-flex items-center gap-2 shadow-md cursor-pointer"
                >
                  Cómo llegar en Google Maps
                </a>
                <a
                  href={`https://wa.me/${(config.whatsapp || "+525512345678").replace(/[^0-9]/g, "")}?text=Hola%20quiero%20hacer%20un%20pedido`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-8 py-3.5 rounded-full text-sm font-semibold text-manteca border border-manteca/30 hover:border-manteca transition-all duration-300 inline-flex items-center gap-2 cursor-pointer"
                >
                  WhatsApp
                </a>
              </div>

              {/* Social Media */}
              {(config.facebook || config.instagram || config.tiktok) && (
                <div className="pt-6 border-t border-manteca/20 mt-6">
                  <p className="text-xs font-semibold text-manteca/50 uppercase tracking-wider mb-4">
                    Síguenos
                  </p>
                  <div className="flex gap-3">
                    {config.facebook && (
                      <a
                        href={config.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 rounded-full bg-manteca/20 border border-manteca/30 text-manteca/60 hover:text-manteca hover:border-manteca transition-all flex items-center justify-center cursor-pointer text-xs"
                      >
                        Facebook
                      </a>
                    )}
                    {config.instagram && (
                      <a
                        href={config.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 rounded-full bg-manteca/20 border border-manteca/30 text-manteca/60 hover:text-manteca hover:border-manteca transition-all flex items-center justify-center cursor-pointer text-xs"
                      >
                        Instagram
                      </a>
                    )}
                    {config.tiktok && (
                      <a
                        href={config.tiktok}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 rounded-full bg-manteca/20 border border-manteca/30 text-manteca/60 hover:text-manteca hover:border-manteca transition-all flex items-center justify-center cursor-pointer text-xs"
                      >
                        TikTok
                      </a>
                    )}
                  </div>
                </div>
              )}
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
      <footer className="bg-carb border-t border-manteca/10 py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-12 md:gap-8 mb-12">
            <div className="sm:col-span-2">
              <div className="flex items-center gap-3 mb-6">
                {config.logo ? (
                  <img
                    src={config.logo}
                    alt={config.name}
                    className="h-10 w-10 rounded-full object-cover border border-manteca/20"
                  />
                ) : null}
                <span className="font-display text-2xl tracking-wide text-manteca leading-none">
                  {(config.name || "TACOS EL PATRÓN").toUpperCase()}
                </span>
              </div>
              <p className="text-manteca/50 text-sm leading-relaxed max-w-sm font-light">
                Burritos, tacos y tortas hechos con pasión tradicional. La calle nos enseñó que lo mejor no necesita ser complicado: buenos ingredientes, buena mano y buen sazón.
              </p>
            </div>
            <div>
              <p className="font-display text-lg text-manteca mb-4">Categorías</p>
              <ul className="space-y-2.5">
                {MENU_CATEGORIES.map((cat) => (
                  <li key={cat}>
                    <button
                      onClick={() => {
                        setSelectedCategory(cat);
                        setSearchQuery("");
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
                    <span><ChefHat className="inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /></span> Pantalla de Cocina (KDS)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin"
                    className="text-amber-400 text-sm hover:text-amber-300 transition-colors font-semibold flex items-center gap-1.5"
                  >
                    <span><Crown className="inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /></span> Panel Administrativo
                  </Link>
                </li>
                <li>
                  <a
                    href="#contacto"
                    className="text-manteca/50 text-sm hover:text-terra transition-colors font-light"
                  >
                    <MapPin className="mr-2 inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /> Ubicación y Horarios
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-manteca/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-manteca/40 text-xs font-light">
              © {new Date().getFullYear()} {(config.name || "Tacos El Patrón")}. Todos los derechos reservados.
            </p>
            <div className="flex items-center gap-6 text-manteca/50 text-xs font-light">
              <span>SaaS para Restaurantes · Sistema QR & Cocina KDS</span>
            </div>
          </div>

          {/* Social Media Links */}
          {(config.facebook || config.instagram || config.tiktok) && (
            <div className="mt-8 pt-6 border-t border-manteca/10 flex items-center justify-center gap-4">
              <span className="text-[11px] uppercase tracking-[0.2em] text-manteca/40 font-semibold">
                Síguenos
              </span>
              {config.facebook && (
                <a
                  href={config.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-manteca/10 border border-manteca/20 text-manteca/70 hover:text-white hover:border-terra hover:bg-terra/20 transition-all flex items-center justify-center text-xs font-bold"
                  aria-label="Facebook"
                >
                  f
                </a>
              )}
              {config.instagram && (
                <a
                  href={config.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-manteca/10 border border-manteca/20 text-manteca/70 hover:text-white hover:border-terra hover:bg-terra/20 transition-all flex items-center justify-center text-xs font-bold"
                  aria-label="Instagram"
                >
                  ig
                </a>
              )}
              {config.tiktok && (
                <a
                  href={config.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-manteca/10 border border-manteca/20 text-manteca/70 hover:text-white hover:border-terra hover:bg-terra/20 transition-all flex items-center justify-center text-xs font-bold"
                  aria-label="TikTok"
                >
                  tk
                </a>
              )}
            </div>
          )}
        </div>
      </footer>

      {/* Floating Bottom Cart Bar (When user has items in cart) */}
      {cartCount > 0 && (
        <button
          onClick={() => setCartOpen(true)}
          aria-label="Ver carrito" className="carrito-barra fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 text-white px-6 py-3.5 rounded-full shadow-[0_8px_30px_rgba(234,88,12,0.5)] flex items-center gap-3 font-bold text-sm hover:scale-105 active:scale-95 transition-all cursor-pointer border border-orange-400/40"
        >
          <span className="text-lg"><ShoppingCart className="inline-block h-[1em] w-[1em] align-[-0.1em]" aria-hidden="true" /></span>
          <span>Ver carrito · {cartCount} {cartCount === 1 ? "producto" : "productos"}</span>
          <span className="bg-black/30 px-2.5 py-1 rounded-full text-xs font-black">
            ${cartTotal}
          </span>
        </button>
      )}

      {/* Floating WhatsApp Button */}
      <a
        href={`https://wa.me/${(config.whatsapp || "+525512345678").replace(/[^0-9]/g, "")}?text=Hola%2C%20quiero%20hacer%20un%20pedido`}
        target="_blank"
        rel="noopener noreferrer"
        className={`fixed max-sm:bottom-4 bottom-6 z-40 max-sm:w-11 w-14 max-sm:h-11 h-14 rounded-full bg-[#25D366] text-white shadow-[0_8px_30px_rgba(37,211,102,0.5)] flex items-center justify-center hover:scale-110 active:scale-95 transition-all ${
          cartCount > 0 ? "right-24" : "right-6"
        }`}
        aria-label="Escríbenos por WhatsApp"
      >
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
      </a>
    </div>
  );
}
