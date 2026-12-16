// ── Sistema de Autenticación Limpio ─────────────────────────────────────────────

export type UserRole =
  | "mesero"
  | "cocina"
  | "repartidor"
  | "cajero"
  | "gerente"
  | "super_admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  restaurantId?: string; // null para super_admin
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

const AUTH_KEY = "saas_auth_v1";

// ── PERMISOS POR ROL ─────────────────────────────────────────────────────────────

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  mesero: ["menu:read", "mesas:read", "pedidos:create", "pedidos:read"],
  cocina: ["kds:read", "pedidos:update"],
  repartidor: ["pedidos:read", "pedidos:update", "gps:use"],
  cajero: ["menu:read", "pedidos:read", "pedidos:write", "caja:read", "reportes:read"],
  gerente: [
    "menu:read",
    "menu:write",
    "mesas:read",
    "mesas:write",
    "pedidos:read",
    "pedidos:write",
    "staff:read",
    "staff:write",
    "caja:read",
    "reportes:read",
  ],
  super_admin: ["*"], // Todo acceso
};

// ── GETTERS & SETTERS ─────────────────────────────────────────────────────────────

export function getAuth(): AuthState {
  if (typeof window === "undefined") return { user: null, isAuthenticated: false };
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return { user: null, isAuthenticated: false };
    const parsed = JSON.parse(raw) as { user: User };
    return { user: parsed.user, isAuthenticated: !!parsed.user };
  } catch {
    return { user: null, isAuthenticated: false };
  }
}

export function setAuth(user: User | null) {
  if (typeof window === "undefined") return;
  if (user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify({ user }));
  } else {
    localStorage.removeItem(AUTH_KEY);
  }
  window.dispatchEvent(new CustomEvent("saas:auth-changed", { detail: { user } }));
}

export function login(email: string, password: string): User | null {
  // TODO: Integrar con backend real
  // Por ahora, login simulado para desarrollo

  const mockUsers: User[] = [
    {
      id: "usr-1",
      name: "Carlos Mesero",
      email: "mesero@demo.com",
      role: "mesero",
      restaurantId: "rest-1",
    },
    {
      id: "usr-2",
      name: "Chef Ana",
      email: "cocina@demo.com",
      role: "cocina",
      restaurantId: "rest-1",
    },
    {
      id: "usr-3",
      name: "Pedro Repartidor",
      email: "repartidor@demo.com",
      role: "repartidor",
      restaurantId: "rest-1",
    },
    {
      id: "usr-3b",
      name: "Luis Cajero",
      email: "cajero@demo.com",
      role: "cajero",
      restaurantId: "rest-1",
    },
    {
      id: "usr-4",
      name: "Laura Gerente",
      email: "gerente@demo.com",
      role: "gerente",
      restaurantId: "rest-1",
    },
    {
      id: "usr-5",
      name: "Admin Sistema",
      email: "admin@saas.com",
      role: "super_admin",
      restaurantId: undefined,
    },
  ];

  const user = mockUsers.find((u) => u.email === email);
  if (user) {
    setAuth(user);
    return user;
  }
  return null;
}

export function logout() {
  setAuth(null);
}

export function hasPermission(user: User | null, permission: string): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return true;
  const permissions = ROLE_PERMISSIONS[user.role] || [];
  return permissions.includes("*") || permissions.includes(permission);
}

export function subscribeToAuth(callback: (auth: AuthState) => void) {
  if (typeof window === "undefined") return () => {};

  const handleCustom = (e: Event) => {
    const ce = e as CustomEvent<{ user: User | null }>;
    callback({ user: ce.detail.user, isAuthenticated: !!ce.detail.user });
  };

  window.addEventListener("saas:auth-changed", handleCustom);
  return () => window.removeEventListener("saas:auth-changed", handleCustom);
}
