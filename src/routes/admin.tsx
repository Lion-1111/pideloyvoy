import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";
import { compressImage } from "../lib/image-utils"; import { AdminPortada } from "../components/Portada";
import { useAuth } from "../hooks/use-auth"; import { ArrowUpRight, Banknote, Bell, BellOff, Motorbike, Briefcase, Camera, ChartColumn, ChefHat, CircleCheck, ClipboardList, Crown, FolderOpen, Hourglass, Inbox, LayoutGrid, MapPin, NotebookPen, Package, Play, Printer, QrCode, RefreshCw, Settings, Smartphone, Square, Timer, TriangleAlert, Users, UtensilsCrossed, Wallet } from "lucide-react";
import {
  type Order,
  getOrders,
  subscribeToOrders,
  playKitchenChime,
  acceptOrder,
  cancelOrder,
  assignDriver,
  unassignDriver,
} from "../lib/orders-store";
import {
  type AdminMenuItem,
  type AdminTable,
  type StaffMember,
  type RestaurantConfig,
  type Shift,
  getAdminMenuItems,
  saveAdminMenuItems,
  getAdminTables,
  saveAdminTables,
  getAdminStaff,
  saveAdminStaff,
  getAdminConfig,
  saveAdminConfig,
  getAdminShift,
  saveAdminShift,
  generateRandomToken,
} from "../lib/admin-store";

export const Route = createFileRoute("/admin")({
  component: AdminPanel,
});

function AdminPanel() {
  const { user } = useAuth();
  const restaurantId = user?.restaurantId ?? "rest-1";
  const [activeTab, setActiveTab] = useState<
    "pedidos" | "menu" | "mesas" | "turnos" | "staff" | "portada" | "config"
  >("pedidos");

  // Stores
  const [menuItems, setMenuItems] = useState<AdminMenuItem[]>([]);
  const [tables, setTables] = useState<AdminTable[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [config, setConfig] = useState<RestaurantConfig>(getAdminConfig());
  const [shift, setShift] = useState<Shift>(getAdminShift());

  // Live orders (pedidos tab)
  const [orders, setOrders] = useState<Order[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [rejectTarget, setRejectTarget] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Modals
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminMenuItem | null>(null);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [qrModalTable, setQrModalTable] = useState<AdminTable | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [imgUploading, setImgUploading] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [heroUploading, setHeroUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [dishForm, setDishForm] = useState({
    name: "",
    price: "",
    category: "Burritos" as AdminMenuItem["category"],
    desc: "",
    ingredientsText: "",
    img: "",
    badge: "",
  });

  const [tableForm, setTableForm] = useState({
    number: "",
    name: "",
    zone: "Interior",
  });

  const [staffForm, setStaffForm] = useState({
    name: "",
    role: "Mesero" as StaffMember["role"],
    assignedZone: "Interior",
  });

  // Load initial data (filtrado por restaurante del usuario)
  useEffect(() => {
    setMenuItems(getAdminMenuItems(restaurantId));
    setTables(getAdminTables(restaurantId));
    setStaff(getAdminStaff(restaurantId));
    setConfig(getAdminConfig(restaurantId));
    setShift(getAdminShift(restaurantId));
    setOrders(getOrders(restaurantId));
  }, [restaurantId]);

  // Live orders subscription + kitchen chime on new orders
  useEffect(() => {
    const unsubscribe = subscribeToOrders((newOrders, notifyKitchen) => {
      setOrders(newOrders.filter((o) => o.restaurantId === restaurantId));
      if (notifyKitchen && soundEnabled) {
        playKitchenChime();
      }
    });
    return unsubscribe;
  }, [restaurantId, soundEnabled]);

  // Generate real QR code when opening the QR modal
  useEffect(() => {
    if (!qrModalTable || typeof window === "undefined") {
      setQrDataUrl("");
      return;
    }
    const url = `${window.location.origin}/?t=${qrModalTable.token}`;
    QRCode.toDataURL(url, { width: 256, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [qrModalTable]);

  // ── MENU CRUD ──────────────────────────────────────────────────────────────
  const handleToggleAvailability = (id: string) => {
    const updated = menuItems.map((item) =>
      item.id === id ? { ...item, available: !item.available } : item
    );
    setMenuItems(updated);
    saveAdminMenuItems(updated, restaurantId);
  };

  const handleOpenEditItem = (item: AdminMenuItem) => {
    setEditingItem(item);
    setDishForm({
      name: item.name,
      price: String(item.price),
      category: item.category,
      desc: item.desc,
      ingredientsText: (item.ingredients ?? []).join(", "),
      img: item.img,
      badge: item.badge || "",
    });
    setItemModalOpen(true);
  };

  const handleOpenNewItem = () => {
    setEditingItem(null);
    setDishForm({
      name: "",
      price: "",
      category: "Burritos",
      desc: "",
      ingredientsText: "",
      img: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=800&q=85&auto=format",
      badge: "",
    });
    setItemModalOpen(true);
  };

  const handleSaveDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishForm.name || !dishForm.price) return;

    const parsedIngredients = dishForm.ingredientsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    let updated: AdminMenuItem[];
    if (editingItem) {
      updated = menuItems.map((item) =>
        item.id === editingItem.id
          ? {
              ...item,
              name: dishForm.name,
              price: Number(dishForm.price),
              category: dishForm.category,
              desc: dishForm.desc,
              ingredients: parsedIngredients.length > 0 ? parsedIngredients : undefined,
              img: dishForm.img || "/burrito 1.jpg",
              badge: dishForm.badge || undefined,
            }
          : item
      );
    } else {
      const newItem: AdminMenuItem = {
        id: "dish-" + Date.now(),
        restaurantId,
        name: dishForm.name,
        price: Number(dishForm.price),
        category: dishForm.category,
        desc: dishForm.desc,
        ingredients: parsedIngredients.length > 0 ? parsedIngredients : undefined,
        img: dishForm.img || "/burrito 1.jpg",
        available: true,
        badge: dishForm.badge || undefined,
      };
      updated = [newItem, ...menuItems];
    }

    setMenuItems(updated);
    saveAdminMenuItems(updated, restaurantId);
    setItemModalOpen(false);
  };

  const handleDeleteDish = (id: string) => {
    if (confirm("¿Estás seguro de eliminar este platillo del menú?")) {
      const updated = menuItems.filter((item) => item.id !== id);
      setMenuItems(updated);
      saveAdminMenuItems(updated, restaurantId);
    }
  };

  // ── TABLES & QR ────────────────────────────────────────────────────────────
  const handleRegenerateToken = (tableId: string) => {
    const newToken = generateRandomToken();
    const updated = tables.map((t) => (t.id === tableId ? { ...t, token: newToken } : t));
    setTables(updated);
    saveAdminTables(updated, restaurantId);
    alert(`Token regenerado con éxito. El QR anterior ha quedado desactivado. Nuevo token: ${newToken}`);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableForm.number) return;

    const newTbl: AdminTable = {
      id: "tbl-" + Date.now(),
      restaurantId,
      number: tableForm.number,
      name: tableForm.name || `Mesa ${tableForm.number}`,
      zone: tableForm.zone,
      token: generateRandomToken(),
      active: true,
    };

    const updated = [...tables, newTbl];
    setTables(updated);
    saveAdminTables(updated, restaurantId);
    setTableModalOpen(false);
    setTableForm({ number: "", name: "", zone: "Interior" });
  };

  // ── LIVE ORDERS (PEDIDOS) ────────────────────────────────────────────────
  const activeOrders = orders.filter((o) => o.status !== "entregado" && o.status !== "cancelado");
  const drivers = staff.filter((s) => s.role === "Repartidor" && s.active);

  const handleAcceptOrder = (orderId: string, eta: number) => {
    acceptOrder(orderId, eta);
    setOrders(getOrders(restaurantId));
  };

  const handleRejectOrder = () => {
    if (!rejectTarget) return;
    const reason = rejectReason.trim() || "Sin motivo especificado";
    cancelOrder(rejectTarget.id, reason, user?.name || "Admin");
    setRejectTarget(null);
    setRejectReason("");
    setOrders(getOrders(restaurantId));
  };

  const handleAssignDriver = (orderId: string, driverId: string) => {
    if (!driverId) {
      unassignDriver(orderId);
    } else {
      const driver = drivers.find((d) => d.id === driverId);
      if (driver) assignDriver(orderId, driver.id, driver.name);
    }
    setOrders(getOrders(restaurantId));
  };

  // ── SHIFT & METRICS ────────────────────────────────────────────────────────
  const shiftOrders = getOrders(restaurantId).filter((o) => o.status !== "cancelado");
  const activeOrdersCount = shiftOrders.filter((o) => o.status !== "entregado").length;
  const shiftTotalSales = shiftOrders.reduce((s, o) => s + o.total, 0);

  const handleToggleShift = () => {
    if (shift.isOpen) {
      if (activeOrdersCount > 0) {
        const proceed = confirm(
          `<TriangleAlert className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> ATENCIÓN: Hay ${activeOrdersCount} comanda(s) activas pendientes de entrega.\n\n¿Deseas cerrar el turno de todos modos?`
        );
        if (!proceed) return;
      }
      const updated: Shift = {
        ...shift,
        isOpen: false,
        closedAt: new Date().toISOString(),
      };
      setShift(updated);
      saveAdminShift(updated);
    } else {
      const updated: Shift = {
        id: "shf-" + Date.now(),
        restaurantId,
        name: "Turno de Servicio",
        openedAt: new Date().toISOString(),
        openedBy: "Admin / Dueño",
        isOpen: true,
      };
      setShift(updated);
      saveAdminShift(updated);
    }
  };

  // ── STAFF ──────────────────────────────────────────────────────────────────
  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.name) return;

    const newMember: StaffMember = {
      id: "stf-" + Date.now(),
      restaurantId,
      name: staffForm.name,
      role: staffForm.role,
      active: true,
      assignedZone: staffForm.role === "Mesero" ? staffForm.assignedZone : undefined,
    };

    const updated = [...staff, newMember];
    setStaff(updated);
    saveAdminStaff(updated, restaurantId);
    setStaffModalOpen(false);
    setStaffForm({ name: "", role: "Mesero", assignedZone: "Interior" });
  };

  const handleToggleStaff = (id: string) => {
    const updated = staff.map((s) => (s.id === id ? { ...s, active: !s.active } : s));
    setStaff(updated);
    saveAdminStaff(updated, restaurantId);
  };

  // ── CONFIG ─────────────────────────────────────────────────────────────────
  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveAdminConfig(config);
    alert("Configuración del restaurante guardada con éxito.");
  };

  // ── IMAGE UPLOAD ───────────────────────────────────────────────────────────
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgUploading(true);
    try {
      const compressed = await compressImage(file);
      setDishForm((f) => ({ ...f, img: compressed }));
    } catch {
      alert("Error al procesar la imagen. Intenta con otra foto.");
    } finally {
      setImgUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // ── LOGO & HERO IMAGE UPLOADS ─────────────────────────────────────────────
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const compressed = await compressImage(file);
      setConfig((c) => ({ ...c, logo: compressed }));
    } catch {
      alert("Error al procesar el logo. Intenta con otra imagen.");
    } finally {
      setLogoUploading(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHeroUploading(true);
    try {
      const compressed = await compressImage(file);
      setConfig((c) => ({
        ...c,
        heroImages: [...(c.heroImages ?? []), compressed].slice(0, 6),
      }));
    } catch {
      alert("Error al procesar la imagen. Intenta con otra foto.");
    } finally {
      setHeroUploading(false);
      if (heroInputRef.current) heroInputRef.current.value = "";
    }
  };

  const handleRemoveHero = (idx: number) => {
    setConfig((c) => ({
      ...c,
      heroImages: (c.heroImages ?? []).filter((_, i) => i !== idx),
    }));
  };

  const handleZoneChange = (idx: number, field: "name" | "fee", value: string) => {
    setConfig((c) => {
      const zones = [...(c.deliveryZones ?? [])];
      zones[idx] = { ...zones[idx], [field]: field === "fee" ? Number(value) : value };
      return { ...c, deliveryZones: zones };
    });
  };

  const handleAddZone = () => {
    setConfig((c) => ({
      ...c,
      deliveryZones: [...(c.deliveryZones ?? []), { name: "", fee: 0 }],
    }));
  };

  const handleRemoveZone = (idx: number) => {
    setConfig((c) => ({
      ...c,
      deliveryZones: (c.deliveryZones ?? []).filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="min-h-screen bg-[#0d0906] text-white font-sans flex flex-col md:flex-row">
      {/* ── SIDEBAR ───────────────────────────────────────────────────────── */}
      <aside className="w-full md:w-64 bg-[#140e09] border-r border-[#26170f] flex flex-col justify-between p-5 flex-shrink-0">
        <div>
          {/* Brand */}
          <div className="flex items-center gap-3 mb-8 px-2">
            <div>
              <h1 className="font-serif font-black text-lg text-white leading-tight">
                {config.name}
              </h1>
              <span className="text-[11px] text-orange-400 font-bold uppercase tracking-wider block">
                Panel de Administración
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {[
              { id: "pedidos", label: "Pedidos en Vivo", badge: activeOrders.length },
              { id: "menu", label: "Platillos & Menú", badge: menuItems.length },
              { id: "mesas", label: "Mesas & Códigos QR", badge: tables.length },
              { id: "turnos", label: "Turnos & Reportes", badge: shift.isOpen ? "Abierto" : "Cerrado" },
              { id: "staff", label: "Personal & Roles", badge: staff.length },
              { id: "portada", label: "Portada" }, { id: "config", label: "Configuración" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg"
                    : "text-stone-400 hover:text-white hover:bg-[#1f140d]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span>{tab.label}</span>
                </div>
                {tab.badge !== undefined && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      activeTab === tab.id
                        ? "bg-black/30 text-white"
                        : tab.badge === "Abierto"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-[#271910] text-stone-400"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Quick External Links */}
        <div className="pt-6 border-t border-[#26170f] space-y-2 text-xs">
          <Link
            to="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#1b120c] hover:bg-[#251810] text-stone-300 hover:text-white transition-all font-semibold"
          >
            <span><Smartphone className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Ver Menú Cliente</span>
            <span><ArrowUpRight className="ml-1 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /></span>
          </Link>
          <Link
            to="/cocina"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#1b120c] hover:bg-[#251810] text-orange-400 hover:text-orange-300 transition-all font-semibold"
          >
            <span><ChefHat className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Pantalla Cocina KDS</span>
            <span><ArrowUpRight className="ml-1 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /></span>
          </Link>
        </div>
      </aside>

      {/* ── MAIN CONTENT AREA ────────────────────────────────────────────── */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        {/* ══════════════════════════════════════════════════════════════════
             TAB 0: PEDIDOS EN VIVO (aceptar / rechazar / ETA / asignar repartidor)
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "pedidos" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-3xl font-black text-white">Pedidos en Vivo</h2>
                <p className="text-xs md:text-sm text-stone-400 mt-1">
                  Acepta o rechaza pedidos nuevos, define el tiempo estimado y asigna repartidor para domicilios.
                </p>
              </div>
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  soundEnabled
                    ? "bg-stone-800/80 border-stone-700 text-stone-200"
                    : "bg-red-500/20 border-red-500/40 text-red-300"
                }`}
              >
                {soundEnabled ? <><Bell className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Aviso sonoro activo</> : <><BellOff className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Aviso silenciado</>}
              </button>
            </div>

            {activeOrders.length === 0 ? (
              <div className="bg-[#170f0a] border border-[#271911] rounded-3xl p-12 text-center">
                <span className="text-5xl block mb-3"><Inbox className="mx-auto h-12 w-12" aria-hidden="true" /></span>
                <p className="font-serif text-xl text-white font-bold">Sin pedidos activos</p>
                <p className="text-xs text-stone-400 mt-1">
                  Cuando un cliente ordene desde el menú o un QR, aparecerá aquí en tiempo real.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {activeOrders.map((ord) => {
                  const isNew = ord.status === "recibido";
                  const statusPill: Record<string, { label: string; cls: string }> = {
                    recibido: { label: "Nuevo", cls: "bg-amber-500/20 text-amber-400 border-amber-500/40" },
                    en_preparacion: { label: "Preparando", cls: "bg-blue-500/20 text-blue-400 border-blue-500/40" },
                    listo: { label: "Listo", cls: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" },
                    en_camino: { label: "En camino", cls: "bg-purple-500/20 text-purple-400 border-purple-500/40" },
                  };
                  const pill = statusPill[ord.status] ?? statusPill.recibido;

                  return (
                    <div
                      key={ord.id}
                      className={`bg-[#170f0a] border rounded-3xl p-5 flex flex-col gap-3 shadow-xl ${
                        isNew ? "border-amber-500/50" : "border-[#271911]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-serif text-xl font-black text-white">
                            #{ord.orderNumber}
                          </span>
                          <span className="text-[11px] text-stone-400 block">
                            {ord.tableName} · {new Date(ord.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${pill.cls}`}>
                          {pill.label}
                        </span>
                      </div>

                      {/* Items */}
                      <div className="bg-[#120b07] border border-[#23150d] rounded-2xl p-3 space-y-1">
                        {ord.items.map((it, i) => (
                          <div key={i} className="flex justify-between text-xs">
                            <span className="text-stone-300">{it.qty}× {it.name}</span>
                            <span className="text-stone-500">${it.price * it.qty}</span>
                          </div>
                        ))}
                        <div className="flex justify-between text-xs font-bold pt-1.5 border-t border-[#2d1e15]">
                          <span className="text-stone-400">Total</span>
                          <span className="text-orange-500">${ord.total}</span>
                        </div>
                      </div>

                      {/* Delivery info */}
                      {ord.type === "domicilio" && ord.deliveryInfo && (
                        <div className="text-[11px] text-stone-400 space-y-0.5 bg-emerald-900/10 border border-emerald-500/20 rounded-xl p-2.5">
                          <p className="text-emerald-400 font-bold"><Motorbike className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Domicilio</p>
                          <p>{ord.deliveryInfo.customerName} · {ord.deliveryInfo.phone}</p>
                          {ord.deliveryInfo.calle && (
                            <p><MapPin className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {ord.deliveryInfo.calle} #{ord.deliveryInfo.numero}{ord.deliveryInfo.colonia ? `, ${ord.deliveryInfo.colonia}` : ""}</p>
                          )}
                          {ord.deliveryInfo.deliveryZone && <p>Zona: {ord.deliveryInfo.deliveryZone}</p>}
                          <p>
                            <Banknote className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {ord.deliveryInfo.paymentMethod === "efectivo" ? "Efectivo" : ord.deliveryInfo.paymentMethod === "tarjeta" ? "Tarjeta" : "Transferencia"}
                            {ord.deliveryInfo.cashChangeFor ? ` · cambio de ${ord.deliveryInfo.cashChangeFor}` : ""}
                          </p>
                        </div>
                      )}

                      {ord.customerNotes && (
                        <p className="text-[11px] text-amber-300/90 italic bg-amber-500/5 border border-amber-500/20 rounded-xl p-2">
                          <NotebookPen className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> {ord.customerNotes}
                        </p>
                      )}

                      {/* ETA */}
                      {ord.etaMinutes && (
                        <p className="text-[11px] text-stone-400">
                          <Timer className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Tiempo estimado: <strong className="text-white">{ord.etaMinutes} min</strong>
                        </p>
                      )}

                      {/* Driver assignment (solo domicilios) */}
                      {ord.type === "domicilio" && ord.status !== "cancelado" && (
                        <div>
                          <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block mb-1">
                            Repartidor
                          </label>
                          <select
                            value={ord.driverId ?? ""}
                            onChange={(e) => handleAssignDriver(ord.id, e.target.value)}
                            className="w-full bg-[#120b07] border border-[#2d1e15] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-orange-500 cursor-pointer"
                          >
                            <option value="">Sin asignar</option>
                            {drivers.map((d) => (
                              <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                          </select>
                          {ord.driverName && (
                            <p className="text-[10px] text-emerald-400 mt-1">Asignado: {ord.driverName}</p>
                          )}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2 mt-auto pt-1">
                        {isNew && (
                          <>
                            {[15, 25, 40].map((eta) => (
                              <button
                                key={eta}
                                onClick={() => handleAcceptOrder(ord.id, eta)}
                                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-all cursor-pointer"
                                title={`Aceptar con ${eta} min de espera`}
                              >
                                ✓ {eta} min
                              </button>
                            ))}
                            <button
                              onClick={() => { setRejectTarget(ord); setRejectReason(""); }}
                              className="px-3 py-2 rounded-xl bg-red-600/20 border border-red-500/40 text-red-400 text-[11px] font-bold hover:bg-red-600/30 transition-all cursor-pointer"
                            >
                              Rechazar
                            </button>
                          </>
                        )}
                        {!isNew && ord.status !== "en_camino" && ord.status !== "entregado" && (
                          <button
                            onClick={() => {
                              const reason = prompt("Motivo de cancelación:", "Pedido cancelado por el restaurante");
                              if (reason !== null) {
                                cancelOrder(ord.id, reason || "Sin motivo", user?.name || "Admin");
                                setOrders(getOrders(restaurantId));
                              }
                            }}
                            className="w-full py-2 rounded-xl bg-red-600/10 border border-red-500/30 text-red-400 text-[11px] font-bold hover:bg-red-600/20 transition-all cursor-pointer"
                          >
                            Cancelar pedido
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
             TAB 1: MENU & DISHES (CRUD + AGOTADO HOY)
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "menu" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-3xl font-black text-white">Catálogo de Platillos</h2>
                <p className="text-xs md:text-sm text-stone-400 mt-1">
                  Administra fotos, precios, ingredientes y activa o desactiva con el switch de <strong>Agotado por hoy</strong>.
                </p>
              </div>
              <button
                onClick={handleOpenNewItem}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <span>+</span> Nuevo Platillo
              </button>
            </div>

            {/* Dishes Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {menuItems.map((dish) => (
                <div
                  key={dish.id}
                  className={`bg-[#170f0a] border rounded-3xl overflow-hidden transition-all flex flex-col justify-between ${
                    dish.available ? "border-[#271911]" : "border-red-950/60 opacity-60"
                  }`}
                >
                  <div>
                    {/* Top image */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-black/50">
                      <img src={dish.img} alt={dish.name} className="w-full h-full object-cover" />
                      {dish.badge && (
                        <span className="absolute top-3 left-3 bg-orange-600 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full shadow">
                          {dish.badge}
                        </span>
                      )}
                      {!dish.available && (
                        <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center">
                          <span className="bg-red-600 text-white font-black text-xs uppercase px-3 py-1.5 rounded-full shadow-lg">
                            <TriangleAlert className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Agotado por hoy
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h3 className="font-serif font-bold text-lg text-white leading-tight">
                          {dish.name}
                        </h3>
                        <span className="text-orange-500 font-black text-lg">${dish.price}</span>
                      </div>
                      <span className="text-[10px] font-bold text-stone-400 bg-[#24170f] px-2 py-0.5 rounded-full inline-block mb-2">
                        {dish.category}
                      </span>
                      <p className="text-stone-400 text-xs font-light line-clamp-2 leading-relaxed">
                        {dish.desc}
                      </p>
                    </div>
                  </div>

                  {/* Actions & Availability Switch */}
                  <div className="p-4 bg-[#120b07] border-t border-[#23150d] flex items-center justify-between gap-3">
                    {/* Switch Agotado */}
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={dish.available}
                        onChange={() => handleToggleAvailability(dish.id)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-stone-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600 relative" />
                      <span className="text-[11px] font-bold text-stone-300">
                        {dish.available ? "Disponible" : "Agotado"}
                      </span>
                    </label>

                    {/* Edit & Delete Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEditItem(dish)}
                        className="px-3 py-1.5 rounded-lg bg-[#22160e] hover:bg-[#2f1f14] text-stone-300 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteDish(dish.id)}
                        className="px-2 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold transition-all cursor-pointer"
                        title="Eliminar platillo"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
             TAB 2: TABLES & QR CODES
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "mesas" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-3xl font-black text-white">Mesas & Códigos QR</h2>
                <p className="text-xs md:text-sm text-stone-400 mt-1">
                  Cada mesa tiene un token aleatorio único. Si se daña o despega la calcomanía, regeneras el token y el QR viejo muere al instante.
                </p>
              </div>
              <button
                onClick={() => setTableModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <span>+</span> Nueva Mesa
              </button>
            </div>

            {/* Tables Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {tables.map((tbl) => (
                <div
                  key={tbl.id}
                  className="bg-[#170f0a] border border-[#271911] rounded-3xl p-5 flex flex-col justify-between shadow-xl"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div>
                          <h3 className="font-serif font-black text-xl text-white leading-tight">
                            {tbl.name}
                          </h3>
                          <span className="text-xs text-stone-400">Zona: {tbl.zone}</span>
                        </div>
                      </div>
                      <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] px-2 py-0.5 rounded-full font-bold">
                        Activa
                      </span>
                    </div>

                    <div className="bg-[#120b07] border border-[#23150d] rounded-2xl p-3 my-4 space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-stone-400 font-semibold">Token seguro:</span>
                        <span className="font-mono text-orange-400 font-bold tracking-wider">
                          {tbl.token}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-stone-400 font-semibold">Enlace QR:</span>
                        <a
                          href={`/?t=${tbl.token}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-stone-300 hover:text-orange-400 underline truncate max-w-[150px]"
                        >
                          /?t={tbl.token}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#23150d]">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setQrModalTable(tbl)}
                        className="py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <QrCode className="inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Ver / Imprimir QR
                      </button>
                      <button
                        onClick={() => handleRegenerateToken(tbl.id)}
                        className="py-2.5 rounded-xl bg-[#22160e] hover:bg-[#2d1d13] text-stone-300 hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-[#352115]"
                        title="Cambia el token aleatorio para invalidar calcomanías viejas"
                      >
                        <RefreshCw className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Regenerar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
             TAB 3: SHIFTS & REPORTS
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "turnos" && (
          <div className="space-y-8">
            <div>
              <h2 className="font-serif text-3xl font-black text-white">Turnos de Servicio & Reportes</h2>
              <p className="text-xs md:text-sm text-stone-400 mt-1">
                Abre y cierra turnos. Todo pedido queda etiquetado con su turno. El sistema avisa si quedan mesas abiertas antes de cerrar.
              </p>
            </div>

            {/* Current Shift Status Card */}
            <div className="bg-[#170f0a] border border-[#271911] rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className={`w-3 h-3 rounded-full ${
                        shift.isOpen ? "bg-emerald-400 animate-pulse" : "bg-red-500"
                      }`}
                    />
                    <h3 className="font-serif font-black text-2xl text-white">
                      {shift.name} {shift.isOpen ? "(En Curso)" : "(Cerrado)"}
                    </h3>
                  </div>
                  <p className="text-xs text-stone-400">
                    Abierto: {new Date(shift.openedAt).toLocaleString()} por <strong>{shift.openedBy}</strong>
                  </p>
                </div>

                <button
                  onClick={handleToggleShift}
                  className={`px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-lg transition-all active:scale-95 cursor-pointer ${
                    shift.isOpen
                      ? "bg-red-600 hover:bg-red-500 text-white"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white"
                  }`}
                >
                  {shift.isOpen ? <><Square className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Cerrar Turno de Servicio</> : <><Play className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Abrir Nuevo Turno</>}
                </button>
              </div>

              {/* Warning if tables open */}
              {shift.isOpen && activeOrdersCount > 0 && (
                <div className="mt-6 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-center gap-3 text-amber-300 text-xs">
                  <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>
                    Hay <strong>{activeOrdersCount} comanda(s) activas</strong> en curso en este turno. Si cierras el turno ahora, asegúrate de cobrar las cuentas pendientes.
                  </span>
                </div>
              )}
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-[#170f0a] border border-[#271911] rounded-3xl p-5 shadow-xl">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">
                  Ventas del Turno
                </span>
                <span className="font-serif text-3xl font-black text-orange-500">
                  ${shiftTotalSales}
                </span>
                <span className="text-[11px] text-stone-500 block mt-2">
                  Total acumulado en comandas
                </span>
              </div>

              <div className="bg-[#170f0a] border border-[#271911] rounded-3xl p-5 shadow-xl">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">
                  Comandas Totales
                </span>
                <span className="font-serif text-3xl font-black text-white">
                  {shiftOrders.length}
                </span>
                <span className="text-[11px] text-stone-500 block mt-2">
                  Pedidos registrados en sistema
                </span>
              </div>

              <div className="bg-[#170f0a] border border-[#271911] rounded-3xl p-5 shadow-xl">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">
                  Comandas Activas
                </span>
                <span className="font-serif text-3xl font-black text-amber-400">
                  {activeOrdersCount}
                </span>
                <span className="text-[11px] text-stone-500 block mt-2">
                  Mesas en preparación o listas
                </span>
              </div>

              <div className="bg-[#170f0a] border border-[#271911] rounded-3xl p-5 shadow-xl">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">
                  Platillo Estrella
                </span>
                {(() => {
                  const itemCounts: Record<string, { name: string; count: number }> = {};
                  shiftOrders.forEach((o) =>
                    o.items.forEach((i) => {
                      if (!itemCounts[i.id]) itemCounts[i.id] = { name: i.name, count: 0 };
                      itemCounts[i.id].count += i.qty;
                    })
                  );
                  const topItem = Object.values(itemCounts).sort((a, b) => b.count - a.count)[0];
                  return (
                    <>
                      <span className="font-serif text-xl font-bold text-white truncate block">
                        {topItem?.name ?? "Sin pedidos aún"}
                      </span>
                      <span className="text-[11px] text-emerald-400 block mt-2 font-semibold">
                        {topItem ? `El más pedido · ${topItem.count} veces` : "Haz tu primer pedido para ver el ranking"}
                      </span>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
             TAB 4: STAFF & EMPLOYEES
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "staff" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-3xl font-black text-white">Personal & Cuentas de Acceso</h2>
                <p className="text-xs md:text-sm text-stone-400 mt-1">
                  Crea cuentas para tus meseros y cocina. Los meseros atienden mesas asignadas; la cocina solo ve comandas sin precios.
                </p>
              </div>
              <button
                onClick={() => setStaffModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <span>+</span> Agregar Empleado
              </button>
            </div>

            {/* Staff Table / Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {staff.map((emp) => (
                <div
                  key={emp.id}
                  className="bg-[#170f0a] border border-[#271911] rounded-3xl p-5 flex items-center justify-between shadow-xl"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#24170f] border border-[#352115] flex items-center justify-center text-xl font-bold text-orange-400">
                      {emp.role === "Gerente" ? <Briefcase className="h-5 w-5" aria-hidden="true" /> : emp.role === "Cocina" ? <ChefHat className="h-5 w-5" aria-hidden="true" /> : <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">{emp.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] font-bold text-orange-400 bg-orange-600/10 px-2 py-0.5 rounded-full border border-orange-500/20">
                          {emp.role}
                        </span>
                        {emp.assignedZone && (
                          <span className="text-[10px] text-stone-400">
                            Zona: {emp.assignedZone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleStaff(emp.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      emp.active
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-red-500/20 hover:text-red-300"
                        : "bg-stone-800 text-stone-500 border border-stone-700"
                    }`}
                  >
                    {emp.active ? "Activo" : "Inactivo"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
             TAB 5: RESTAURANT CONFIGURATION
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "portada" && <AdminPortada />} {activeTab === "config" && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="font-serif text-3xl font-black text-white">Configuración del Negocio</h2>
              <p className="text-xs md:text-sm text-stone-400 mt-1">
                Datos generales que aparecen en el menú de tus clientes y en el número al que llegan los pedidos por WhatsApp.
              </p>
            </div>

            <form onSubmit={handleSaveConfig} className="bg-[#170f0a] border border-[#271911] rounded-3xl p-6 md:p-8 space-y-5 shadow-2xl">
              <div>
                <label className="text-xs font-bold text-stone-300 block mb-1.5">
                  Nombre del Restaurante
                </label>
                <input
                  type="text"
                  value={config.name}
                  onChange={(e) => setConfig({ ...config, name: e.target.value })}
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-300 block mb-1.5">
                  Número de WhatsApp para Pedidos (con código de país)
                </label>
                <input
                  type="text"
                  value={config.whatsapp}
                  onChange={(e) => setConfig({ ...config, whatsapp: e.target.value })}
                  placeholder="+52 55 1234 5678"
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                />
                <p className="text-[11px] text-stone-500 mt-1">
                  Aquí llegarán los mensajes de respaldo que el cliente envía tras guardar su comanda.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-stone-300 block mb-1.5">
                    Moneda
                  </label>
                  <input
                    type="text"
                    value={config.currency}
                    onChange={(e) => setConfig({ ...config, currency: e.target.value })}
                    className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-300 block mb-1.5">
                    Color Primario de Marca
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.primaryColor}
                      onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                      className="w-10 h-10 rounded-xl bg-transparent border-0 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-stone-400">{config.primaryColor}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-300 block mb-1.5">
                  Horario de Atención
                </label>
                <input
                  type="text"
                  value={config.schedule}
                  onChange={(e) => setConfig({ ...config, schedule: e.target.value })}
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                />
              </div>

              {/* Delivery Config */}
              <div className="border-t border-[#26170f] pt-4">
                <p className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-3">Configuración de Domicilio</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Costo de Envío ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={config.deliveryFee ?? 25}
                      onChange={(e) => setConfig({ ...config, deliveryFee: Number(e.target.value) })}
                      className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Pedido Mínimo Domicilio ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={config.minDeliveryOrder ?? 150}
                      onChange={(e) => setConfig({ ...config, minDeliveryOrder: Number(e.target.value) })}
                      className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Location & Contact */}
              <div className="border-t border-[#26170f] pt-4">
                <p className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-3">Ubicación y Contacto</p>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Dirección
                    </label>
                    <input
                      type="text"
                      value={config.address || ""}
                      onChange={(e) => setConfig({ ...config, address: e.target.value })}
                      placeholder="Av. Revolución 847, Col. San Ángel"
                      className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Ciudad
                    </label>
                    <input
                      type="text"
                      value={config.city || ""}
                      onChange={(e) => setConfig({ ...config, city: e.target.value })}
                      placeholder="Ciudad de México, CDMX 01000"
                      className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Teléfono
                    </label>
                    <input
                      type="text"
                      value={config.phone || ""}
                      onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                      placeholder="+52 55 1234 5678"
                      className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Social Media */}
              <div className="border-t border-[#26170f] pt-4">
                <p className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-3">Redes Sociales</p>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Facebook URL
                    </label>
                    <input
                      type="url"
                      value={config.facebook || ""}
                      onChange={(e) => setConfig({ ...config, facebook: e.target.value })}
                      placeholder="https://facebook.com/tu-restaurante"
                      className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Instagram URL
                    </label>
                    <input
                      type="url"
                      value={config.instagram || ""}
                      onChange={(e) => setConfig({ ...config, instagram: e.target.value })}
                      placeholder="https://instagram.com/tu-restaurante"
                      className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      TikTok URL
                    </label>
                    <input
                      type="url"
                      value={config.tiktok || ""}
                      onChange={(e) => setConfig({ ...config, tiktok: e.target.value })}
                      placeholder="https://tiktok.com/@tu-restaurante"
                      className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Zones */}
              <div className="border-t border-[#26170f] pt-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-bold text-orange-400 uppercase tracking-wider">
                    Zonas de Reparto
                  </p>
                  <button
                    type="button"
                    onClick={handleAddZone}
                    className="text-[11px] font-bold text-orange-400 hover:text-orange-300 cursor-pointer"
                  >
                    + Agregar zona
                  </button>
                </div>
                <div className="space-y-2">
                  {(config.deliveryZones ?? []).map((zone, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={zone.name}
                        onChange={(e) => handleZoneChange(idx, "name", e.target.value)}
                        placeholder="Nombre de la zona"
                        className="flex-1 bg-[#120b07] border border-[#26170f] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                      />
                      <input
                        type="number"
                        min={0}
                        value={zone.fee ?? ""}
                        onChange={(e) => handleZoneChange(idx, "fee", e.target.value)}
                        placeholder="Envío $"
                        className="w-24 bg-[#120b07] border border-[#26170f] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveZone(idx)}
                        className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs cursor-pointer"
                        title="Quitar zona"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {(config.deliveryZones ?? []).length === 0 && (
                    <p className="text-[11px] text-stone-500">
                      Sin zonas definidas. Si la zona tiene envío propio, el cliente elegirá su zona al pedir a domicilio.
                    </p>
                  )}
                </div>
              </div>

              {/* Logo & Hero Images */}
              <div className="border-t border-[#26170f] pt-4">
                <p className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-3">Imagenes</p>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Logo del Restaurante
                    </label>
                    <div className="flex items-center gap-3">
                      {config.logo && (
                        <img
                          src={config.logo}
                          alt="Logo"
                          className="w-14 h-14 rounded-full object-cover border border-[#352115]"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                        />
                      )}
                      <div className="flex flex-col gap-1.5 flex-1">
                        <input
                          type="url"
                          value={config.logo?.startsWith("data:") ? "" : config.logo || ""}
                          onChange={(e) => setConfig({ ...config, logo: e.target.value })}
                          placeholder="https://... o sube una imagen"
                          className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                        />
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={logoUploading}
                          onClick={() => logoInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-[#22160e] hover:bg-[#2f1f14] border border-[#352115] text-stone-300 hover:text-white text-[11px] font-semibold transition-all cursor-pointer w-fit disabled:opacity-50"
                        >
                          {logoUploading ? <><Hourglass className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Subiendo...</> : <><Camera className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Subir logo desde dispositivo</>}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-stone-300 block mb-1.5">
                      Fotos del Hero <span className="text-stone-500 font-normal">(se muestran en carrusel, máx. 6)</span>
                    </label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {(config.heroImages ?? []).map((src, i) => (
                        <div key={i} className="relative w-20 h-14 rounded-lg overflow-hidden border border-[#352115] group">
                          <img src={src} alt={`Hero ${i + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemoveHero(i)}
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] leading-none cursor-pointer hover:bg-red-600"
                            title="Quitar"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <input
                      ref={heroInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleHeroUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={heroUploading || (config.heroImages?.length ?? 0) >= 6}
                      onClick={() => heroInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-[#22160e] hover:bg-[#2f1f14] border border-[#352115] text-stone-300 hover:text-white text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {heroUploading ? <><Hourglass className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Subiendo...</> : "+ Agregar foto al hero"}
                    </button>
                    {(config.heroImages?.length ?? 0) === 0 && (
                      <p className="text-[10px] text-stone-500 mt-1.5">
                        Si no subes fotos, se usan las imágenes por defecto del sitio.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-sm tracking-wide shadow-lg transition-all cursor-pointer"
              >
                Guardar Cambios de Configuración
              </button>
            </form>
          </div>
        )}
      </main>

      {/* ── MODAL: CREAR / EDITAR PLATILLO ───────────────────────────────── */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#170f0a] border border-[#271911] rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl">
            <div className="flex justify-between items-center pb-4 border-b border-[#26170f] mb-5">
              <h3 className="font-serif text-2xl font-black text-white">
                {editingItem ? "Editar Platillo" : "Nuevo Platillo"}
              </h3>
              <button
                onClick={() => setItemModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#24170f] text-stone-400 hover:text-white flex items-center justify-center cursor-pointer text-sm"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-stone-300 block mb-1">Nombre del Platillo</label>
                <input
                  type="text"
                  required
                  value={dishForm.name}
                  onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                  placeholder="Ej: Burrito de Cecina"
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-300 block mb-1">Precio ($ MXN)</label>
                  <input
                    type="number"
                    required
                    value={dishForm.price}
                    onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })}
                    placeholder="110"
                    className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-300 block mb-1">Categoría</label>
                  <select
                    value={dishForm.category}
                    onChange={(e) =>
                      setDishForm({ ...dishForm, category: e.target.value as AdminMenuItem["category"] })
                    }
                    className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500 cursor-pointer"
                  >
                    <option value="Burritos">Burritos</option>
                    <option value="Tortas">Tortas</option>
                    <option value="Tacos">Tacos</option>
                    <option value="Bebidas">Bebidas</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-300 block mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={dishForm.desc}
                  onChange={(e) => setDishForm({ ...dishForm, desc: e.target.value })}
                  placeholder="Tortilla de harina recién hecha, frijoles refritos..."
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500 resize-none"
                />
              </div>

              <div>
                <label className="font-bold text-stone-300 block mb-1">
                  Ingredientes <span className="text-stone-500 font-normal">(separados por coma)</span>
                </label>
                <input
                  type="text"
                  value={dishForm.ingredientsText}
                  onChange={(e) => setDishForm({ ...dishForm, ingredientsText: e.target.value })}
                  placeholder="Carne asada, Queso Oaxaca, Aguacate, Pico de gallo"
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-300 block mb-1">URL Foto (o /burrito 1.jpg)</label>
                  <input
                    type="text"
                    value={dishForm.img.startsWith("data:") ? "" : dishForm.img}
                    onChange={(e) => setDishForm({ ...dishForm, img: e.target.value })}
                    placeholder="/burrito 1.jpg"
                    className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-300 block mb-1">Etiqueta Especial (Opcional)</label>
                  <input
                    type="text"
                    value={dishForm.badge}
                    onChange={(e) => setDishForm({ ...dishForm, badge: e.target.value })}
                    placeholder="Ej: EL MÁS PEDIDO, NUEVO"
                    className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Image Upload + Preview */}
              <div>
                <label className="font-bold text-stone-300 block mb-2"><Camera className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Subir Foto desde Dispositivo</label>
                <div className="flex items-center gap-3">
                  {dishForm.img && (
                    <img
                      src={dishForm.img}
                      alt="preview"
                      className="w-16 h-16 object-cover rounded-xl border border-[#352115]"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  )}
                  <div className="flex flex-col gap-1.5 flex-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={imgUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-[#22160e] hover:bg-[#2f1f14] border border-[#352115] text-stone-300 hover:text-white text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                    >
                      {imgUploading ? <><Hourglass className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Procesando...</> : <><FolderOpen className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Elegir imagen (cámara o galería)</>}
                    </button>
                    {dishForm.img && dishForm.img.startsWith("data:") && (
                      <span className="text-[10px] text-emerald-400 font-semibold"><CircleCheck className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Foto cargada correctamente</span>
                    )}
                    <span className="text-[10px] text-stone-500">La imagen se comprime automáticamente para ahorrar espacio</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-stone-800 text-stone-300 font-bold hover:bg-stone-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold cursor-pointer shadow-lg"
                >
                  Guardar Platillo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: NUEVA MESA ────────────────────────────────────────────── */}
      {tableModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#170f0a] border border-[#271911] rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl">
            <div className="flex justify-between items-center pb-4 border-b border-[#26170f] mb-5">
              <h3 className="font-serif text-2xl font-black text-white">Crear Nueva Mesa</h3>
              <button
                onClick={() => setTableModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#24170f] text-stone-400 hover:text-white flex items-center justify-center cursor-pointer text-sm"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveTable} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-stone-300 block mb-1">Número de Mesa</label>
                <input
                  type="text"
                  required
                  value={tableForm.number}
                  onChange={(e) => setTableForm({ ...tableForm, number: e.target.value })}
                  placeholder="Ej: 9"
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="font-bold text-stone-300 block mb-1">Nombre Descriptivo (Opcional)</label>
                <input
                  type="text"
                  value={tableForm.name}
                  onChange={(e) => setTableForm({ ...tableForm, name: e.target.value })}
                  placeholder="Ej: Mesa 9 (o Sala VIP)"
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="font-bold text-stone-300 block mb-1">Zona</label>
                <select
                  value={tableForm.zone}
                  onChange={(e) => setTableForm({ ...tableForm, zone: e.target.value })}
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500 cursor-pointer"
                >
                  <option value="Interior">Interior</option>
                  <option value="Terraza">Terraza</option>
                  <option value="Barra">Barra</option>
                  <option value="Jardín">Jardín</option>
                  <option value="Mostrador">Mostrador</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTableModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-stone-800 text-stone-300 font-bold hover:bg-stone-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold cursor-pointer shadow-lg"
                >
                  Generar Mesa & QR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: VER / IMPRIMIR QR ─────────────────────────────────────── */}
      {qrModalTable && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#170f0a] border border-[#271911] rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl">
            <h3 className="font-serif text-2xl font-black text-white mb-1">
              {qrModalTable.name}
            </h3>
            <p className="text-xs text-stone-400 mb-6">
              Zona {qrModalTable.zone} · Token: <span className="font-mono text-orange-400">{qrModalTable.token}</span>
            </p>

            {/* QR Code real */}
            <div className="bg-white p-6 rounded-2xl mx-auto shadow-inner inline-block">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`QR ${qrModalTable.name}`} className="w-48 h-48 mx-auto block" />
              ) : (
                <div className="w-48 h-48 flex items-center justify-center text-stone-400 text-xs">
                  Generando QR...
                </div>
              )}
              <p className="text-[10px] text-black font-black uppercase tracking-wider mt-3">
                Escanea para pedir · {config.name}
              </p>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setQrModalTable(null)}
                className="flex-1 py-2.5 rounded-xl bg-stone-800 text-stone-300 font-bold text-xs hover:bg-stone-700 cursor-pointer"
              >
                Cerrar
              </button>
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs cursor-pointer shadow"
              >
                <Printer className="mr-1.5 inline-block h-[1.1em] w-[1.1em] align-[-0.15em]" aria-hidden="true" /> Imprimir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: RECHAZAR PEDIDO ──────────────────────────────────────── */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#170f0a] border border-[#271911] rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-black text-white mb-1">
              Rechazar pedido #{rejectTarget.orderNumber}
            </h3>
            <p className="text-xs text-stone-400 mb-4">
              {rejectTarget.tableName} · ${rejectTarget.total}
            </p>
            <label className="text-xs font-bold text-stone-300 block mb-1.5">Motivo del rechazo</label>
            <select
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-orange-500 cursor-pointer mb-3"
            >
              <option value="">Selecciona un motivo...</option>
              <option value="Producto agotado">Producto agotado</option>
              <option value="Fuera de zona de reparto">Fuera de zona de reparto</option>
              <option value="Tiempo de espera muy alto">Tiempo de espera muy alto</option>
              <option value="Restaurante cerrado">Restaurante cerrado</option>
              <option value="Otro">Otro</option>
            </select>
            <div className="flex gap-3">
              <button
                onClick={() => setRejectTarget(null)}
                className="flex-1 py-2.5 rounded-xl bg-stone-800 text-stone-300 font-bold text-xs hover:bg-stone-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleRejectOrder}
                disabled={!rejectReason}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer disabled:opacity-40"
              >
                Rechazar pedido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: AGREGAR EMPLEADO ──────────────────────────────────────── */}
      {staffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#170f0a] border border-[#271911] rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl">
            <div className="flex justify-between items-center pb-4 border-b border-[#26170f] mb-5">
              <h3 className="font-serif text-2xl font-black text-white">Alta de Personal</h3>
              <button
                onClick={() => setStaffModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#24170f] text-stone-400 hover:text-white flex items-center justify-center cursor-pointer text-sm"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-stone-300 block mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  placeholder="Ej: Daniel Sánchez"
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="font-bold text-stone-300 block mb-1">Rol / Cargo</label>
                <select
                  value={staffForm.role}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, role: e.target.value as StaffMember["role"] })
                  }
                  className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500 cursor-pointer"
                >
                  <option value="Mesero">Mesero (ve mesas asignadas)</option>
                  <option value="Cocina">Cocina (KDS comandas)</option>
                  <option value="Repartidor">Repartidor (domicilios y GPS)</option>
                  <option value="Gerente">Gerente / Dueño (permisos completos)</option>
                </select>
              </div>

              {staffForm.role === "Mesero" && (
                <div>
                  <label className="font-bold text-stone-300 block mb-1">Zona Asignada</label>
                  <select
                    value={staffForm.assignedZone}
                    onChange={(e) => setStaffForm({ ...staffForm, assignedZone: e.target.value })}
                    className="w-full bg-[#120b07] border border-[#26170f] rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-orange-500 cursor-pointer"
                  >
                    <option value="Interior">Interior</option>
                    <option value="Terraza">Terraza</option>
                    <option value="Barra">Barra</option>
                    <option value="Jardín">Jardín</option>
                  </select>
                </div>
              )}

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-stone-800 text-stone-300 font-bold hover:bg-stone-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold cursor-pointer shadow-lg"
                >
                  Guardar Empleado
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

