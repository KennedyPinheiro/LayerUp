"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useToast } from "@/components/ui/toast-provider";

const LEGACY_FAVORITES_KEY = "layerup-favoritos";
const PENDING_FAVORITE_KEY = "layerup-favorito-pendente";
type FavoritesContextValue = { ids: number[]; savingIds: number[]; toggle: (productId: number) => Promise<void> };
const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function readPendingFavorite() {
  try {
    const id = Number(sessionStorage.getItem(PENDING_FAVORITE_KEY));
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

function clearPendingFavorite() {
  try {
    sessionStorage.removeItem(PENDING_FAVORITE_KEY);
  } catch {
    // A conclusão continua funcionando na sessão atual.
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<number[]>([]);
  const [savingIds, setSavingIds] = useState<number[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const requestRef = useRef(0);
  const activeUserRef = useRef<string | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    try {
      // Guest favorites from the old local-only implementation have no account owner.
      localStorage.removeItem(LEGACY_FAVORITES_KEY);
    } catch {
      // Remote, account-scoped favorites still work when local storage is unavailable.
    }

    const loadForUser = async (id: string | null) => {
      const request = ++requestRef.current;
      if (!active) return;
      if (activeUserRef.current !== id) {
        activeUserRef.current = id;
        setUserId(null);
        setIds([]);
        setSavingIds([]);
      }
      if (!id || !supabase) return;

      const { data, error } = await supabase.from("favoritos").select("produto_id").eq("comprador_id", id);
      if (error || !active || request !== requestRef.current) return;
      setUserId(id);
      let remoteIds = (data ?? []).map((row: { produto_id: number }) => Number(row.produto_id));
      setIds(remoteIds);

      const pendingId = readPendingFavorite();
      if (pendingId !== null) {
        if (!remoteIds.includes(pendingId)) {
          const { error: saveError } = await supabase.from("favoritos").upsert({ comprador_id: id, produto_id: pendingId }, { onConflict: "comprador_id,produto_id" });
          if (saveError || !active || request !== requestRef.current) return;
          remoteIds = [...remoteIds, pendingId];
          setIds(remoteIds);
          showToast("success", "Produto adicionado aos favoritos.");
        }
        clearPendingFavorite();
      }
    };

    if (supabase) {
      void supabase.auth.getUser().then(({ data }) => loadForUser(data.user?.id ?? null)).catch(() => undefined);
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setTimeout(() => { void loadForUser(session?.user.id ?? null); }, 0);
      });
      return () => { active = false; subscription.unsubscribe(); };
    }

    return () => { active = false; };
  }, [showToast]);

  const toggle = useCallback(async (productId: number) => {
    if (savingIds.includes(productId)) return;
    const supabase = getSupabaseBrowserClient();

    try {
      const { data, error: authError } = await supabase?.auth.getUser() ?? { data: { user: null }, error: null };
      if (authError) throw authError;
      const currentUser = data.user;
      if (!currentUser) {
        try {
          sessionStorage.setItem(PENDING_FAVORITE_KEY, String(productId));
        } catch {
          showToast("error", "Não foi possível guardar sua ação pendente. Tente novamente.");
          return;
        }
        window.dispatchEvent(new Event("layerup:auth-required"));
        if (!supabase) showToast("error", "Configure o Supabase para entrar e salvar favoritos.");
        return;
      }
      if (!supabase) throw new Error("Supabase indisponível.");

      let currentIds = userId === currentUser.id ? ids : [];
      if (userId !== currentUser.id) {
        const { data: favoriteRows, error } = await supabase.from("favoritos").select("produto_id").eq("comprador_id", currentUser.id);
        if (error) throw error;
        currentIds = (favoriteRows ?? []).map((row: { produto_id: number }) => Number(row.produto_id));
      }
      const nextFavorite = !currentIds.includes(productId);
      setSavingIds((current) => [...new Set([...current, productId])]);
      const result = nextFavorite
        ? await supabase.from("favoritos").upsert({ comprador_id: currentUser.id, produto_id: productId }, { onConflict: "comprador_id,produto_id" })
        : await supabase.from("favoritos").delete().eq("comprador_id", currentUser.id).eq("produto_id", productId);
      if (result.error) throw result.error;

      const updatedIds = nextFavorite ? [...new Set([...currentIds, productId])] : currentIds.filter((id) => id !== productId);
      setUserId(currentUser.id);
      setIds(updatedIds);
      showToast("success", nextFavorite ? "Produto adicionado aos favoritos." : "Produto removido dos favoritos.");
    } catch {
      showToast("error", "Não foi possível atualizar seus favoritos. Tente novamente.");
    } finally {
      setSavingIds((current) => current.filter((id) => id !== productId));
    }
  }, [ids, savingIds, showToast, userId]);

  const value = useMemo(() => ({ ids, savingIds, toggle }), [ids, savingIds, toggle]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites precisa estar dentro de FavoritesProvider.");
  return context;
}
