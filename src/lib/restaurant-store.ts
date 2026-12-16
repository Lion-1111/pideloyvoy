// ── Restaurant Store (Multi-tenant) ─────────────────────────────────────────────

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  whatsapp: string;
  currency: string;
  schedule: string;
  primaryColor: string;
  deliveryFee: number;
  minDeliveryOrder: number;
  isActive: boolean;
  subscriptionStatus: "active" | "trial" | "expired" | "cancelled";
  subscriptionEndsAt?: string;
  createdAt: string;
}

const RESTAURANTS_KEY = "saas_restaurants_v1";

const INITIAL_RESTAURANTS: Restaurant[] = [
  {
    id: "rest-1",
    name: "Tacos El Patrón",
    slug: "tacos-el-patron",
    logo: undefined,
    whatsapp: "+52 55 1234 5678",
    currency: "MXN ($)",
    schedule: "Lunes a Domingo · 12:00 PM — 11:00 PM",
    primaryColor: "#ea580c",
    deliveryFee: 25,
    minDeliveryOrder: 150,
    isActive: true,
    subscriptionStatus: "active",
    subscriptionEndsAt: "2025-12-31",
    createdAt: new Date().toISOString(),
  },
];

// ── GETTERS & SETTERS ─────────────────────────────────────────────────────────────

export function getRestaurants(): Restaurant[] {
  if (typeof window === "undefined") return INITIAL_RESTAURANTS;
  try {
    const raw = localStorage.getItem(RESTAURANTS_KEY);
    if (!raw) {
      localStorage.setItem(RESTAURANTS_KEY, JSON.stringify(INITIAL_RESTAURANTS));
      return INITIAL_RESTAURANTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_RESTAURANTS;
  }
}

export function getRestaurantById(id: string): Restaurant | undefined {
  const restaurants = getRestaurants();
  return restaurants.find((r) => r.id === id);
}

export function getRestaurantBySlug(slug: string): Restaurant | undefined {
  const restaurants = getRestaurants();
  return restaurants.find((r) => r.slug === slug);
}

export function saveRestaurant(restaurant: Restaurant): void {
  if (typeof window === "undefined") return;
  const restaurants = getRestaurants();
  const index = restaurants.findIndex((r) => r.id === restaurant.id);
  let updated: Restaurant[];

  if (index >= 0) {
    updated = restaurants.map((r) => (r.id === restaurant.id ? restaurant : r));
  } else {
    updated = [...restaurants, restaurant];
  }

  localStorage.setItem(RESTAURANTS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent("saas:restaurants-updated", { detail: updated }));
}

export function deleteRestaurant(id: string): void {
  if (typeof window === "undefined") return;
  const restaurants = getRestaurants();
  const updated = restaurants.filter((r) => r.id !== id);
  localStorage.setItem(RESTAURANTS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent("saas:restaurants-updated", { detail: updated }));
}

export function generateRestaurantId(): string {
  return "rest-" + Date.now();
}
