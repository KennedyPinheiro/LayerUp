"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useToast } from "@/components/ui/toast-provider";

const FAVORITES_KEY = "layerup-favoritos";
type FavoritesContextValue = { ids: number[]; savingIds: number[]; toggle: (productId: number) => Promise<void> };
const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function readLocalFavorites() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
    return Array.isArray(value) ? [...new Set(value.filter((id): id is number => Number.isInteger(id)))] : [];
  } catch {
    localStorage.removeItem(FAVORITES_KEY);
    return [];
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<number[]>([]);
  const [savingIds, setSavingIds] = useState<number[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    setIds(readLocalFavorites());
    const supabase = getSupabaseBrowserClient();

    const loadForUser = async (id: string | null) => {
      if (!active) return;
      setUserId(id);
      if (!id || !supabase) return;
      const localIds = readLocalFavorites();
      const { data, error } = await supabase.from("favoritos").select("produto_id").eq("comprador_id", id);
      if (error || !active) return;
      const remoteIds = (data ?? []).map((row: { produto_id: number }) => Number(row.produto_id));
      const merged = [...new Set([...remoteIds, ...localIds])];
      const missing = localIds.filter((productId) => !remoteIds.includes(productId));
      if (missing.length) {
        await supabase.from("favoritos").upsert(missing.map((produto_id) => ({ comprador_id: id, produto_id })), { onConflict: "comprador_id,produto_id" });
      }
      if (!active) return;
      setIds(merged);
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(merged));
    };

    if (supabase) {
      void supabase.auth.getUser().then(({ data }) => loadForUser(data.user?.id ?? null)).catch(() => undefined);
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { void loadForUser(session?.user.id ?? null); });
      const syncStorage = (event: StorageEvent) => {
        if (event.key === FAVORITES_KEY) setIds(readLocalFavorites());
      };
      const syncSameWindow = () => setIds(readLocalFavorites());
      window.addEventListener("storage", syncStorage);
      window.addEventListener("layerup:favorites-updated", syncSameWindow);
      return () => { active = false; subscription.unsubscribe(); window.removeEventListener("storage", syncStorage); window.removeEventListener("layerup:favorites-updated", syncSameWindow); };
    }

    const syncStorage = (event: StorageEvent) => {
      if (event.key === FAVORITES_KEY) setIds(readLocalFavorites());
    };
    const syncSameWindow = () => setIds(readLocalFavorites());
    window.addEventListener("storage", syncStorage);
    window.addEventListener("layerup:favorites-updated", syncSameWindow);
    return () => { active = false; window.removeEventListener("storage", syncStorage); window.removeEventListener("layerup:favorites-updated", syncSameWindow); };
  }, []);

  const toggle = useCallback(async (productId: number) => {
    if (savingIds.includes(productId)) return;
    const nextFavorite = !ids.includes(productId);
    setSavingIds((current) => [...current, productId]);
    try {
      const supabase = getSupabaseBrowserClient();
      if (supabase && userId) {
        const result = nextFavorite
          ? await supabase.from("favoritos").upsert({ comprador_id: userId, produto_id: productId }, { onConflict: "comprador_id,produto_id" })
          : await supabase.from("favoritos").delete().eq("comprador_id", userId).eq("produto_id", productId);
        if (result.error) throw result.error;
      }

      const updated = nextFavorite ? [...new Set([...ids, productId])] : ids.filter((id) => id !== productId);
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
      setIds(updated);
      window.dispatchEvent(new Event("layerup:favorites-updated"));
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
