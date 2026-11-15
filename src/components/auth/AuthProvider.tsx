"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";
import dynamic from "next/dynamic";
import type { AuthMode, AuthReason } from "./AuthDialog";
import { forgetCart, syncCartFor, watchCart } from "./cart-sync";

export type AuthUser = { id: string; email: string; name: string };

type AuthApi = {
  user: AuthUser | null;
  /** true until the session has been read once */
  loading: boolean;
  /** Runs `action` now when signed in; otherwise opens the sign-in dialog and runs it right after signing in. */
  requireAuth: (action: () => void, reason?: AuthReason) => void;
  openAuth: (mode?: AuthMode, reason?: AuthReason) => void;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthApi | null>(null);

// loaded the first time someone needs to sign in, so no page pays for the dialog up front
const AuthDialog = dynamic(() => import("./AuthDialog").then((m) => m.AuthDialog), { ssr: false });

export function useAuth() {
  const api = useContext(Ctx);
  if (!api) throw new Error("useAuth needs <AuthProvider>");
  return api;
}

/**
 * Sign-in is only asked for when it's needed (placing an order, saving a build, keeping the cart across devices).
 * Browsing, compare, the builder and the cart all work as a guest.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data, isPending, refetch } = authClient.useSession();
  const user: AuthUser | null = data?.user ? { id: data.user.id, email: data.user.email, name: data.user.name } : null;
  const router = useRouter();
  const [dialog, setDialog] = useState<{ open: boolean; mode: AuthMode; reason?: AuthReason }>({ open: false, mode: "signIn" });
  const pending = useRef<(() => void) | null>(null);
  // stays true once opened, so the dialog can animate closed instead of unmounting
  const [dialogUsed, setDialogUsed] = useState(false);
  if (dialog.open && !dialogUsed) setDialogUsed(true);

  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    void syncCartFor(userId);
    return watchCart(userId);
  }, [userId]);

  const requireAuth = useCallback(
    (action: () => void, reason?: AuthReason) => {
      if (userId) return action();
      pending.current = action;
      setDialog({ open: true, mode: "signIn", reason });
    },
    [userId],
  );

  const openAuth = useCallback((mode: AuthMode = "signIn", reason?: AuthReason) => {
    pending.current = null;
    setDialog({ open: true, mode, reason });
  }, []);

  const onSignedIn = useCallback(
    async (id: string) => {
      setDialog((d) => ({ ...d, open: false }));
      await syncCartFor(id);
      await refetch();
      router.refresh();
      const action = pending.current;
      pending.current = null;
      action?.();
    },
    [refetch, router],
  );

  const signOut = useCallback(async () => {
    await authClient.signOut();
    forgetCart();
    await refetch();
    router.refresh();
  }, [refetch, router]);

  return (
    <Ctx.Provider value={{ user, loading: isPending, requireAuth, openAuth, signOut }}>
      {children}
      {dialogUsed ? (
      <AuthDialog
        open={dialog.open}
        mode={dialog.mode}
        reason={dialog.reason}
        onModeChange={(mode) => setDialog((d) => ({ ...d, mode }))}
        onOpenChange={(open) => {
          if (!open) pending.current = null;
          setDialog((d) => ({ ...d, open }));
        }}
        onSignedIn={onSignedIn}
      />
      ) : null}
    </Ctx.Provider>
  );
}
