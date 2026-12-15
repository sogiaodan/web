"use client";

import React, { createContext, useContext, useEffect, useState, useRef, useCallback, useSyncExternalStore } from "react";
import { SystemAdmin } from "@/types/system-admin";
import { systemAdminApi } from "@/lib/system-admin-api";
import { useRouter, usePathname } from "next/navigation";
import { ADMIN_PATHS } from "@/lib/admin-host";

// True on the client after hydration, false during SSR and the hydration
// render. Replaces a `setIsMounted(true)` effect (react-hooks/set-state-in-effect).
const subscribeNoop = () => () => {};
const useIsClient = () => useSyncExternalStore(subscribeNoop, () => true, () => false);

interface SystemAdminContextType {
  admin: SystemAdmin | null;
  isLoading: boolean;
  login: (admin: SystemAdmin) => void;
  logout: () => Promise<void>;
  refreshContext: () => Promise<void>;
}

const SystemAdminContext = createContext<SystemAdminContextType | undefined>(undefined);

/**
 * Session of the system-admin portal. Active only on the admin host
 * (`enabled`, decided server-side from the Host header in the root layout —
 * see src/lib/admin-host.ts); elsewhere it stays idle with admin = null.
 * Paths here are the portal's public paths (/login, /, /churches…).
 */
export function SystemAdminProvider({
  children,
  enabled = false,
}: {
  children: React.ReactNode;
  enabled?: boolean;
}) {
  const [admin, setAdmin] = useState<SystemAdmin | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const isMounted = useIsClient();
  const router = useRouter();
  const pathname = usePathname();
  const isCheckingRef = useRef(false);
  const redirectSentinel = useRef({ count: 0, lastTime: 0 });
  const pendingRedirect = useRef<string | null>(null);

  const hasAttemptedFetch = useRef(false);

  const loadAdmin = useCallback(async () => {
    if (isCheckingRef.current) return;
    
    // Only on the admin host
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    isCheckingRef.current = true;
    
    // If we haven't attempted a fetch yet, show the full-page loading spinner.
    // Subsequent calls (e.g. from internal navigation) will happen quietly.
    if (!hasAttemptedFetch.current) {
      setIsLoading(true);
    }
    
    // Safety timeout: 5 seconds to prevent permanent white-screen/loading-hang
    const timeout = setTimeout(() => {
      setIsLoading(false);
      isCheckingRef.current = false;
    }, 5000);

    try {
      const response = await systemAdminApi.getMe();
      if (response && response.user) {
        // Only update if it's different to avoid re-render loops (though dependency fix helps)
        setAdmin(prev => {
          if (JSON.stringify(prev) === JSON.stringify(response.user)) return prev;
          return response.user;
        });
      } else {
        setAdmin(null);
      }
    } catch (err: unknown) {
      const error = err as Error & { status?: number };
      const isAuthError = 
        error.status === 401 ||
        error.message?.includes('401') || 
        error.message?.includes('403') || 
        error.message?.includes('not found') ||
        error.message?.includes('Unauthorized') ||
        error.message?.includes('không hợp lệ');
      
      if (isAuthError) {
        setAdmin(null);
        // Clear the stale cookie via backend then hard-redirect.
        // This ensures the browser does NOT re-send the invalid token on next load.
        if (typeof window !== 'undefined' && window.location.pathname !== ADMIN_PATHS.login) {
          try { await systemAdminApi.logout(); } catch { /* ignore */ }
          window.location.href = ADMIN_PATHS.login;
          return;
        }
      }
    } finally {
      hasAttemptedFetch.current = true;
      clearTimeout(timeout);
      setIsLoading(false);
      isCheckingRef.current = false;
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    
    // Trigger loadAdmin once on the admin host.
    // If already attempted (hasAttemptedFetch = true), it silently ignores
    // intra-dashboard navigations (preventing the 429 Too Many Requests loop).
    if (!hasAttemptedFetch.current) {
      loadAdmin();
    }
    
    const handlesysAdminUnauthorized = async () => {
      console.log("[system-admin-provider] Bắt được sự kiện 401 Unauthorized, tiến hành ép đăng xuất.");
      setAdmin(null);
      setIsLoading(false);
      // Call logout to clear the cookie on the server, then hard-redirect
      try { await systemAdminApi.logout(); } catch { /* ignore */ }
      if (typeof window !== 'undefined' && window.location.pathname !== ADMIN_PATHS.login) {
        window.location.href = ADMIN_PATHS.login;
      }
    };
    window.addEventListener("sysadmin:unauthorized", handlesysAdminUnauthorized);
    
    return () => {
      window.removeEventListener("sysadmin:unauthorized", handlesysAdminUnauthorized);
    };
  }, [enabled, loadAdmin, pathname]);

  // Centralized Redirect Logic for System Admin
  useEffect(() => {
    if (!enabled || !isMounted || isLoading) return;

    const isLoginRoute = pathname === ADMIN_PATHS.login;
    const isDashboardRoute = !isLoginRoute;

    // BREAK REDIRECT LOOP
    const now = Date.now();
    if (now - redirectSentinel.current.lastTime > 5000) {
      redirectSentinel.current.count = 0;
    }

    if (pendingRedirect.current === pathname) {
      pendingRedirect.current = null;
    }

    const performRedirect = (target: string) => {
      if (pathname === target) return; 
      if (pendingRedirect.current === target) return;
      
      if (redirectSentinel.current.count > 2) {
        console.error(`[system-admin-sentinel] Loop detected! Blocking redirect to ${target}`);
        return;
      }
      
      redirectSentinel.current.count++;
      redirectSentinel.current.lastTime = now;
      pendingRedirect.current = target;
      router.replace(target);
    };

    if (admin && isLoginRoute) {
      performRedirect(ADMIN_PATHS.home);
    }

    if (!admin && isDashboardRoute) {
      // Use hard redirect so stale React state is fully wiped on next page load
      window.location.href = ADMIN_PATHS.login;
    }
  }, [enabled, admin, isLoading, pathname, router, isMounted]);

  const login = (newAdmin: SystemAdmin) => {
    setAdmin(newAdmin);
  };

  const logout = async () => {
    try {
      await systemAdminApi.logout();
    } finally {
      setAdmin(null);
      router.push(ADMIN_PATHS.login);
    }
  };

  return (
    <SystemAdminContext.Provider
      value={{
        admin,
        isLoading,
        login,
        logout,
        refreshContext: loadAdmin,
      }}
    >
      {children}
    </SystemAdminContext.Provider>
  );
}

export function useSystemAdmin() {
  const context = useContext(SystemAdminContext);
  if (context === undefined) {
    throw new Error("useSystemAdmin must be used within a SystemAdminProvider");
  }
  return context;
}
