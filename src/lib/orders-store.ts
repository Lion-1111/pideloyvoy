// ── Shared Orders & KDS Real-Time Store ──────────────────────────────────────

export type OrderStatus =
  | "recibido"
  | "en_preparacion"
  | "listo"
  | "en_camino"
  | "entregado"
  | "cancelado";

export type OrderItem = {
  id: string;
  name: string;
  price: number;
  qty: number;
  notes?: string;
};

export type DeliveryInfo = {
  customerName: string;
  phone: string;
  colonia?: string;
  calle?: string;
  numero?: string;
  entreCalles?: string;
  referencias?: string;
  gpsLocation?: { lat: number; lng: number };
  paymentMethod?: "efectivo" | "transferencia" | "tarjeta";
  cashChangeFor?: string;
  deliveryZone?: string;
};

export type Order = {
  id: string;
  restaurantId: string;
  orderNumber: number;
  tableName: string;
  zone: string;
  type: "mesa" | "llevar" | "domicilio";
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  customerNotes?: string;
  deliveryInfo?: DeliveryInfo;
  createdAt: string; // ISO
  // Delivery / repartidor
  driverId?: string;
  driverName?: string;
  etaMinutes?: number;
  driverLocation?: { lat: number; lng: number };
  // Cancelación
  cancelReason?: string;
  cancelledBy?: string;
};

export type TableTokenInfo = {
  tableName: string;
  zone: string;
  type: "mesa" | "llevar";
};

// Map of random secure tokens -> real tables
export const TABLE_TOKENS: Record<string, TableTokenInfo> = {
  k3x9: { tableName: "Mesa 5", zone: "Interior", type: "mesa" },
  m2a1: { tableName: "Mesa 1", zone: "Terraza", type: "mesa" },
  b4c8: { tableName: "Mesa 8", zone: "Barra", type: "mesa" },
  t7p2: { tableName: "Mesa 12", zone: "Jardín", type: "mesa" },
  llevar: { tableName: "Para Llevar", zone: "Mostrador", type: "llevar" },
};

export function resolveTableInfo(token: string): TableTokenInfo {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("patron_admin_tables_v1");
      if (raw) {
        const tables = JSON.parse(raw) as Array<{ token: string; name: string; zone: string; number: string }>;
        const found = tables.find((t) => t.token === token);
        if (found) {
          return {
            tableName: found.name,
            zone: found.zone,
            type: found.number === "0" ? "llevar" : "mesa",
          };
        }
      }
    } catch {
      // fallback
    }
  }
  return TABLE_TOKENS[token] || { tableName: "Mesa 5", zone: "Interior", type: "mesa" };
}

const STORAGE_KEY = "patron_orders_v1";

// Initial seed orders for realistic demo
const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-1041",
    restaurantId: "rest-1",
    orderNumber: 1041,
    tableName: "Mesa 2",
    zone: "Terraza",
    type: "mesa",
    status: "en_preparacion",
    items: [
      { id: "burrito-patron", name: "Burrito El Patrón", price: 110, qty: 1 },
      { id: "tacos-pastor", name: "Tacos al Pastor", price: 70, qty: 2 },
    ],
    total: 250,
    customerNotes: "Salsa verde aparte por favor",
    createdAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
  },
  {
    id: "ord-1040",
    restaurantId: "rest-1",
    orderNumber: 1040,
    tableName: "Mesa 8",
    zone: "Barra",
    type: "mesa",
    status: "listo",
    items: [
      { id: "torta-cubana", name: "Torta Cubana", price: 120, qty: 1 },
      { id: "tacos-birria", name: "Quesabirrias", price: 85, qty: 1 },
    ],
    total: 205,
    createdAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
  },
];

// Play pleasant web-audio chime for kitchen alert
export function playKitchenChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = "sine";
    osc2.type = "triangle";

    // Pleasant high restaurant ding
    osc1.frequency.setValueAtTime(880, now); // A5
    osc1.frequency.setValueAtTime(1174.66, now + 0.15); // D6

    osc2.frequency.setValueAtTime(440, now);
    osc2.frequency.setValueAtTime(587.33, now + 0.15);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.7);
    osc2.stop(now + 0.7);
  } catch {
    // Audio might be blocked if user hasn't interacted with page yet
  }
}

// Get stored orders
export function getOrders(restaurantId?: string): Order[] {
  if (typeof window === "undefined") return INITIAL_ORDERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ORDERS));
      return INITIAL_ORDERS;
    }
    const parsed = JSON.parse(raw) as Order[];

    if (restaurantId) {
      return parsed.filter((o) => o.restaurantId === restaurantId);
    }
    return parsed;
  } catch {
    return INITIAL_ORDERS;
  }
}

// Save & broadcast
function saveOrders(orders: Order[], notifyKitchen = false) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));

  // Broadcast to other tabs
  try {
    const channel = new BroadcastChannel("patron_kds_sync");
    channel.postMessage({ type: "ORDERS_UPDATED", orders, notifyKitchen });
    channel.close();
  } catch {
    // Fallback uses storage event
  }

  // Trigger local custom event
  window.dispatchEvent(new CustomEvent("patron:orders-updated", { detail: { orders, notifyKitchen } }));
}

// Create new order
export function createOrder(
  token: string,
  items: OrderItem[],
  customerNotes?: string,
  deliveryInfo?: DeliveryInfo,
  orderType?: "mesa" | "llevar" | "domicilio",
  restaurantId: string = "rest-1",
  deliveryFeeAmount: number = 0
): Order {
  const table = resolveTableInfo(token);
  const currentOrders = getOrders(restaurantId);

  const nextNumber = currentOrders.length > 0
    ? Math.max(...currentOrders.map(o => o.orderNumber)) + 1
    : 1042;

  const finalType: "mesa" | "llevar" | "domicilio" =
    orderType || (deliveryInfo ? "domicilio" : table.type);

  const displayTable =
    finalType === "domicilio"
      ? `Domicilio: ${deliveryInfo?.customerName || "Cliente"}`
      : finalType === "llevar"
      ? "Para Llevar (Mostrador)"
      : table.tableName;

  const displayZone =
    finalType === "domicilio"
      ? deliveryInfo?.colonia ? `Col. ${deliveryInfo.colonia}` : "A Domicilio"
      : table.zone;

  const newOrder: Order = {
    id: "ord-" + nextNumber,
    restaurantId,
    orderNumber: nextNumber,
    tableName: displayTable,
    zone: displayZone,
    type: finalType,
    status: "recibido",
    items,
    total: items.reduce((s, i) => s + i.price * i.qty, 0) + deliveryFeeAmount,
    customerNotes,
    deliveryInfo,
    createdAt: new Date().toISOString(),
  };

  const updated = [newOrder, ...currentOrders];
  saveOrders(updated, true);
  return newOrder;
}

// Update order status
export function updateOrderStatus(orderId: string, status: OrderStatus) {
  const current = getOrders();
  const updated = current.map((ord) => (ord.id === orderId ? { ...ord, status } : ord));
  saveOrders(updated, false);
}

// Aceptar pedido con tiempo estimado
export function acceptOrder(orderId: string, etaMinutes: number) {
  const current = getOrders();
  const updated = current.map((ord) =>
    ord.id === orderId ? { ...ord, status: "en_preparacion" as OrderStatus, etaMinutes } : ord
  );
  saveOrders(updated, false);
}

// Rechazar / cancelar pedido con motivo y responsable
export function cancelOrder(orderId: string, reason: string, cancelledBy: string) {
  const current = getOrders();
  const updated = current.map((ord) =>
    ord.id === orderId
      ? { ...ord, status: "cancelado" as OrderStatus, cancelReason: reason, cancelledBy }
      : ord
  );
  saveOrders(updated, false);
}

// Asignar repartidor a un pedido
export function assignDriver(orderId: string, driverId: string, driverName: string) {
  const current = getOrders();
  const updated = current.map((ord) =>
    ord.id === orderId ? { ...ord, driverId, driverName } : ord
  );
  saveOrders(updated, false);
}

// Quitar asignación de repartidor
export function unassignDriver(orderId: string) {
  const current = getOrders();
  const updated = current.map((ord) => {
    if (ord.id !== orderId) return ord;
    const copy = { ...ord };
    delete copy.driverId;
    delete copy.driverName;
    delete copy.driverLocation;
    return copy;
  });
  saveOrders(updated, false);
}

// Actualizar ubicación GPS del repartidor en camino
export function updateDriverLocation(orderId: string, lat: number, lng: number) {
  const current = getOrders();
  const updated = current.map((ord) =>
    ord.id === orderId ? { ...ord, driverLocation: { lat, lng } } : ord
  );
  saveOrders(updated, false);
}

// Subscribe to real-time order updates
export function subscribeToOrders(callback: (orders: Order[], notifyKitchen: boolean) => void) {
  if (typeof window === "undefined") return () => {};

  const handleCustom = (e: Event) => {
    const ce = e as CustomEvent<{ orders: Order[]; notifyKitchen: boolean }>;
    if (ce.detail) {
      callback(ce.detail.orders, ce.detail.notifyKitchen);
    }
  };

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        callback(JSON.parse(e.newValue), false);
      } catch {
        // ignore
      }
    }
  };

  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel("patron_kds_sync");
    channel.onmessage = (msg) => {
      if (msg.data?.orders) {
        callback(msg.data.orders, !!msg.data.notifyKitchen);
      }
    };
  } catch {
    // BroadcastChannel unsupported
  }

  window.addEventListener("patron:orders-updated", handleCustom);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener("patron:orders-updated", handleCustom);
    window.removeEventListener("storage", handleStorage);
    channel?.close();
  };
}

