import { useEffect, useState } from "react";
import { getAuth, logout, type User, type UserRole } from "../lib/auth-store";
import { useNavigate } from "@tanstack/react-router";

export function useAuth() {
  const [auth, setAuthState] = useState(getAuth());
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = subscribeToAuth((newAuth) => {
      setAuthState(newAuth);
    });
    return unsubscribe;
  }, []);

  const handleLogout = () => {
    logout();
    navigate({ to: "/login" });
  };

  return {
    user: auth.user,
    isAuthenticated: auth.isAuthenticated,
    logout: handleLogout,
  };
}

export function useRequireAuth(allowedRoles?: UserRole[]) {
  const auth = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth.isAuthenticated) {
      navigate({ to: "/login" });
      return;
    }

    if (allowedRoles && auth.user && !allowedRoles.includes(auth.user.role)) {
      navigate({ to: "/dashboard" });
    }
  }, [auth, allowedRoles, navigate]);

  return auth;
}

function subscribeToAuth(callback: (auth: { user: User | null; isAuthenticated: boolean }) => void) {
  if (typeof window === "undefined") return () => {};

  const handleCustom = (e: Event) => {
    const ce = e as CustomEvent<{ user: User | null }>;
    callback({ user: ce.detail.user, isAuthenticated: !!ce.detail.user });
  };

  window.addEventListener("saas:auth-changed", handleCustom);
  return () => window.removeEventListener("saas:auth-changed", handleCustom);
}
