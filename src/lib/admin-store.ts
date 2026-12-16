// ── Admin Store: Menú, Mesas, QR, Turnos, Staff y Configuración (Multi-tenant) ──────────────

export type ExtraOption = {
  id: string;
  name: string;
  type: "size" | "term" | "remove" | "add";
  priceMod?: number; // +5 para grande, -2 para sin algo
  required?: boolean;
};

export type AdminMenuItem = {
  id: string;
  restaurantId: string;
  name: string;
  price: number;
  category: "Burritos" | "Tortas" | "Tacos" | "Bebidas" | "Postres";
  desc: string;
  ingredients?: string[];
  img: string;
  available: boolean; // Switch "Disponible / Agotado hoy"
  badge?: string;
  extras?: ExtraOption[];
};

export type AdminTable = {
  id: string;
  restaurantId: string;
  number: string;
  name: string;
  zone: string;
  token: string;
  active: boolean;
};

export type StaffMember = {
  id: string;
  restaurantId: string;
  name: string;
  role: "Gerente" | "Mesero" | "Cocina" | "Repartidor";
  active: boolean;
  assignedZone?: string;
};

export type RestaurantConfig = {
  restaurantId: string;
  name: string;
  slug: string;
  whatsapp: string;
  currency: string;
  schedule: string;
  primaryColor: string;
  deliveryFee?: number;
  minDeliveryOrder?: number;
  deliveryZones?: { name: string; fee?: number }[];
  address?: string;
  city?: string;
  phone?: string;
  facebook?: string;
  instagram?: string;
  tiktok?: string;
  logo?: string;
  heroImages?: string[];
};

export type Shift = {
  id: string;
  restaurantId: string;
  name: string;
  openedAt: string;
  closedAt?: string;
  openedBy: string;
  isOpen: boolean;
};

const MENU_KEY = "patron_admin_menu_v1";
const TABLES_KEY = "patron_admin_tables_v1";
const CONFIG_KEY = "patron_admin_config_v1";
const STAFF_KEY = "patron_admin_staff_v1";
const SHIFT_KEY = "patron_admin_shift_v1";

const INITIAL_MENU: AdminMenuItem[] = [
  {
    id: "burrito-patron",
    restaurantId: "rest-1",
    category: "Burritos",
    badge: "El más pedido",
    name: "Burrito El Patrón",
    price: 110,
    desc: "El mejor burrito de la ciudad. Tortilla de harina recién hecha, carne asada, arroz, frijoles puercos, queso Oaxaca fundido, aguacate y pico de gallo.",
    ingredients: ["Carne asada", "Tortilla de harina", "Queso Oaxaca", "Frijoles puercos", "Aguacate", "Pico de gallo"],
    img: "/burrito 1.jpg",
    available: true,
    extras: [
      { id: "size-chico", name: "Chico", type: "size", priceMod: -10 },
      { id: "size-mediano", name: "Mediano", type: "size", priceMod: 0 },
      { id: "size-grande", name: "Grande", type: "size", priceMod: 15 },
      { id: "remove-cebolla", name: "Sin cebolla", type: "remove" },
      { id: "add-jalapeno", name: "Con jalapeño extra", type: "add", priceMod: 5 },
    ],
  },
  {
    id: "burrito-norteno",
    restaurantId: "rest-1",
    category: "Burritos",
    name: "Burrito Norteño",
    price: 95,
    desc: "Carne deshebrada en salsa roja, frijoles refritos, queso fundido, aguacate y crema. Tortilla grande de harina.",
    ingredients: ["Carne deshebrada", "Salsa roja", "Frijoles refritos", "Queso fundido", "Aguacate", "Crema"],
    img: "/burrito 2.jpg",
    available: true,
    extras: [
      { id: "remove-cebolla", name: "Sin cebolla", type: "remove" },
      { id: "add-salsa", name: "Salsa extra", type: "add", priceMod: 5 },
    ],
  },
  {
    id: "burrito-bistec",
    restaurantId: "rest-1",
    category: "Burritos",
    name: "Burrito de Bistec",
    price: 105,
    desc: "Bistec a la plancha en tiras, pimientos asados, cebolla, queso fundido y salsa de la casa. Generoso y jugoso.",
    ingredients: ["Bistec a la plancha", "Pimientos asados", "Cebolla", "Queso fundido", "Salsa de la casa"],
    img: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=800&q=85&auto=format",
    available: true,
    extras: [
      { id: "term-bien-cocido", name: "Bien cocido", type: "term" },
      { id: "term-al-punto", name: "Al punto", type: "term" },
      { id: "term-jugoso", name: "Jugoso", type: "term" },
    ],
  },
  {
    id: "torta-cubana",
    restaurantId: "rest-1",
    category: "Tortas",
    badge: "La más pedida",
    name: "Torta Cubana",
    price: 120,
    desc: "Milanesa crujiente, pierna horneada, jamón ahumado, salchicha dorada, queso Oaxaca fundido, aguacate y frijoles en pan telera artesanal.",
    ingredients: ["Milanesa", "Pierna horneada", "Jamón ahumado", "Salchicha dorada", "Queso Oaxaca", "Pan telera"],
    img: "/torta 1.jpg",
    available: true,
    extras: [
      { id: "remove-jamon", name: "Sin jamón", type: "remove" },
      { id: "remove-salchicha", name: "Sin salchicha", type: "remove" },
      { id: "add-queso", name: "Queso extra", type: "add", priceMod: 10 },
    ],
  },
  {
    id: "torta-ahogada",
    restaurantId: "rest-1",
    category: "Tortas",
    name: "Torta Ahogada",
    price: 95,
    desc: "Birote salado con carnitas doradas, bañado en salsa caliente de jitomate y especias con cebolla morada desflemada.",
    ingredients: ["Birote salado", "Carnitas doradas", "Salsa de jitomate", "Cebolla morada", "Limón"],
    img: "/torta 2.jpg",
    available: true,
    extras: [
      { id: "salsa-media", name: "Salsa a media", type: "remove" },
      { id: "salsa-apart", name: "Salsa aparte", type: "add", priceMod: 5 },
    ],
  },
  {
    id: "torta-milanesa",
    restaurantId: "rest-1",
    category: "Tortas",
    name: "Torta de Milanesa",
    price: 90,
    desc: "Milanesa empanizada dorada, frijoles refritos, aguacate hass, jitomate, cebolla blanca y aderezo especial de la casa.",
    img: "https://images.unsplash.com/photo-1555243896-c709bfa0b564?w=800&q=85&auto=format",
    available: true,
    extras: [
      { id: "term-bien-cocido", name: "Bien cocido", type: "term" },
      { id: "term-al-punto", name: "Al punto", type: "term" },
      { id: "add-queso", name: "Queso extra", type: "add", priceMod: 10 },
    ],
  },
  {
    id: "tacos-pastor",
    restaurantId: "rest-1",
    category: "Tacos",
    badge: "El favorito",
    name: "Tacos al Pastor",
    price: 70,
    desc: "Orden de 3 tacos. Carne marinada en achiote tradicional al trompo con piña asada, cebollita picada, cilantro y salsa verde.",
    ingredients: ["Cerdo en achiote", "Piña asada", "Cilantro", "Cebolla", "Tortilla hecha a mano"],
    img: "/tacos 1.jpg",
    available: true,
    extras: [
      { id: "remove-pina", name: "Sin piña", type: "remove" },
      { id: "remove-cilantro", name: "Sin cilantro", type: "remove" },
      { id: "remove-cebolla", name: "Sin cebolla", type: "remove" },
      { id: "add-extra-taco", name: "+1 taco extra", type: "add", priceMod: 25 },
    ],
  },
  {
    id: "tacos-asada",
    restaurantId: "rest-1",
    category: "Tacos",
    name: "Tacos de Asada",
    price: 80,
    desc: "Orden de 3 tacos. Carne de res asada al carbón de mezquite en tortillas recién salidas del comal con guacamole artesanal.",
    ingredients: ["Res al carbón", "Guacamole artesanal", "Cilantro", "Cebolla", "Tortilla de maíz"],
    img: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&q=85&auto=format",
    available: true,
    extras: [
      { id: "term-bien-cocido", name: "Bien cocido", type: "term" },
      { id: "term-al-punto", name: "Al punto", type: "term" },
      { id: "term-jugoso", name: "Jugoso", type: "term" },
      { id: "remove-cebolla", name: "Sin cebolla", type: "remove" },
    ],
  },
  {
    id: "tacos-birria",
    restaurantId: "rest-1",
    category: "Tacos",
    badge: "Con consomé",
    name: "Quesabirrias",
    price: 85,
    desc: "3 quesadillas con carne jugosa de birria doradas al comal, cilantro, cebolla y su tazón de consomé caliente para chopear.",
    ingredients: ["Birria de res", "Queso fundido", "Consomé caliente", "Cilantro", "Cebolla"],
    img: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=800&q=85&auto=format",
    available: true,
    extras: [
      { id: "remove-cilantro", name: "Sin cilantro", type: "remove" },
      { id: "remove-cebolla", name: "Sin cebolla", type: "remove" },
      { id: "add-consome", name: "Consomé extra", type: "add", priceMod: 15 },
    ],
  },
];

const INITIAL_TABLES: AdminTable[] = [
  { id: "tbl-1", restaurantId: "rest-1", number: "1", name: "Mesa 1", zone: "Terraza", token: "m2a1", active: true },
  { id: "tbl-5", restaurantId: "rest-1", number: "5", name: "Mesa 5", zone: "Interior", token: "k3x9", active: true },
  { id: "tbl-8", restaurantId: "rest-1", number: "8", name: "Mesa 8", zone: "Barra", token: "b4c8", active: true },
  { id: "tbl-12", restaurantId: "rest-1", number: "12", name: "Mesa 12", zone: "Jardín", token: "t7p2", active: true },
  { id: "tbl-llevar", restaurantId: "rest-1", number: "0", name: "Para Llevar", zone: "Mostrador", token: "llevar", active: true },
];

const INITIAL_STAFF: StaffMember[] = [
  { id: "stf-1", restaurantId: "rest-1", name: "Carlos Mendoza", role: "Gerente", active: true },
  { id: "stf-2", restaurantId: "rest-1", name: "Sofía Reyes", role: "Mesero", active: true, assignedZone: "Interior" },
  { id: "stf-3", restaurantId: "rest-1", name: "Juan Domínguez", role: "Mesero", active: true, assignedZone: "Terraza" },
  { id: "stf-4", restaurantId: "rest-1", name: "Chef Mateo Hernández", role: "Cocina", active: true },
];

const INITIAL_CONFIG: RestaurantConfig = {
  restaurantId: "rest-1",
  name: "Tacos El Patrón",
  slug: "tacos-el-patron",
  whatsapp: "+52 55 1234 5678",
  currency: "MXN ($)",
  schedule: "Lunes a Domingo · 12:00 PM — 11:00 PM",
  primaryColor: "#ea580c",
  deliveryFee: 25,
  minDeliveryOrder: 150,
  deliveryZones: [
    { name: "Centro", fee: 20 },
    { name: "San Ángel", fee: 25 },
    { name: "Del Valle", fee: 30 },
    { name: "Roma / Condesa", fee: 35 },
  ],
  address: "Av. Revolución 847, Col. San Ángel",
  city: "Ciudad de México, CDMX 01000",
  phone: "+52 55 1234 5678",
  facebook: "https://facebook.com/tacoselpatron",
  instagram: "https://instagram.com/tacoselpatron",
  tiktok: "https://tiktok.com/@tacoselpatron",
  logo: undefined,
  heroImages: undefined,
};

const INITIAL_SHIFT: Shift = {
  id: "shf-1",
  restaurantId: "rest-1",
  name: "Turno Comida / Tarde",
  openedAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
  openedBy: "Admin Principal",
  isOpen: true,
};

// ── GETTERS & SETTERS ─────────────────────────────────────────────────────────

export function getAdminMenuItems(restaurantId?: string): AdminMenuItem[] {
  if (typeof window === "undefined") return INITIAL_MENU;
  try {
    const raw = localStorage.getItem(MENU_KEY);
    if (!raw) {
      localStorage.setItem(MENU_KEY, JSON.stringify(INITIAL_MENU));
      return INITIAL_MENU;
    }
    const parsed = JSON.parse(raw) as AdminMenuItem[];
    const withIngredients = parsed.map((item) => {
      const fixedImg =
        item.img === "https://images.unsplash.com/photo-1613514785943-29006d4550fa?w=800&q=85&auto=format"
          ? "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&q=85&auto=format"
          : item.img;
      if (item.ingredients !== undefined) {
        return fixedImg !== item.img ? { ...item, img: fixedImg } : item;
      }
      const seed = INITIAL_MENU.find((m) => m.id === item.id);
      return seed?.ingredients
        ? { ...item, img: fixedImg, ingredients: seed.ingredients }
        : { ...item, img: fixedImg };
    });

    // Filtrar por restaurantId si se proporciona
    if (restaurantId) {
      return withIngredients.filter((item) => item.restaurantId === restaurantId);
    }
    return withIngredients;
  } catch {
    return INITIAL_MENU;
  }
}

export function saveAdminMenuItems(items: AdminMenuItem[], restaurantId?: string) {
  if (typeof window === "undefined") return;
  let all = items;
  if (restaurantId) {
    const others = getAdminMenuItems().filter((i) => i.restaurantId !== restaurantId);
    all = [...others, ...items];
  }
  localStorage.setItem(MENU_KEY, JSON.stringify(all));
  window.dispatchEvent(new CustomEvent("patron:menu-updated", { detail: items }));
}

export function getAdminTables(restaurantId?: string): AdminTable[] {
  if (typeof window === "undefined") return INITIAL_TABLES;
  try {
    const raw = localStorage.getItem(TABLES_KEY);
    if (!raw) {
      localStorage.setItem(TABLES_KEY, JSON.stringify(INITIAL_TABLES));
      return INITIAL_TABLES;
    }
    const parsed = JSON.parse(raw) as AdminTable[];

    if (restaurantId) {
      return parsed.filter((t) => t.restaurantId === restaurantId);
    }
    return parsed;
  } catch {
    return INITIAL_TABLES;
  }
}

export function saveAdminTables(tables: AdminTable[], restaurantId?: string) {
  if (typeof window === "undefined") return;
  let all = tables;
  if (restaurantId) {
    const others = getAdminTables().filter((t) => t.restaurantId !== restaurantId);
    all = [...others, ...tables];
  }
  localStorage.setItem(TABLES_KEY, JSON.stringify(all));
  window.dispatchEvent(new CustomEvent("patron:tables-updated", { detail: tables }));
}

export function getAdminStaff(restaurantId?: string): StaffMember[] {
  if (typeof window === "undefined") return INITIAL_STAFF;
  try {
    const raw = localStorage.getItem(STAFF_KEY);
    if (!raw) {
      localStorage.setItem(STAFF_KEY, JSON.stringify(INITIAL_STAFF));
      return INITIAL_STAFF;
    }
    const parsed = JSON.parse(raw) as StaffMember[];

    if (restaurantId) {
      return parsed.filter((s) => s.restaurantId === restaurantId);
    }
    return parsed;
  } catch {
    return INITIAL_STAFF;
  }
}

export function saveAdminStaff(staff: StaffMember[], restaurantId?: string) {
  if (typeof window === "undefined") return;
  let all = staff;
  if (restaurantId) {
    const others = getAdminStaff().filter((s) => s.restaurantId !== restaurantId);
    all = [...others, ...staff];
  }
  localStorage.setItem(STAFF_KEY, JSON.stringify(all));
}

export function getAdminConfig(restaurantId?: string): RestaurantConfig {
  if (typeof window === "undefined") return INITIAL_CONFIG;
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(INITIAL_CONFIG));
      return INITIAL_CONFIG;
    }
    const parsed = JSON.parse(raw) as RestaurantConfig;

    if (restaurantId) {
      return parsed.restaurantId === restaurantId ? parsed : INITIAL_CONFIG;
    }
    return parsed;
  } catch {
    return INITIAL_CONFIG;
  }
}

export function saveAdminConfig(cfg: RestaurantConfig) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  window.dispatchEvent(new CustomEvent("patron:config-updated", { detail: cfg }));
}

export function getAdminShift(restaurantId?: string): Shift {
  if (typeof window === "undefined") return INITIAL_SHIFT;
  try {
    const raw = localStorage.getItem(SHIFT_KEY);
    if (!raw) {
      localStorage.setItem(SHIFT_KEY, JSON.stringify(INITIAL_SHIFT));
      return INITIAL_SHIFT;
    }
    const parsed = JSON.parse(raw) as Shift;

    if (restaurantId) {
      return parsed.restaurantId === restaurantId ? parsed : INITIAL_SHIFT;
    }
    return parsed;
  } catch {
    return INITIAL_SHIFT;
  }
}

export function saveAdminShift(shift: Shift) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SHIFT_KEY, JSON.stringify(shift));
}

export function generateRandomToken(): string {
  return Math.random().toString(36).substring(2, 8);
}

