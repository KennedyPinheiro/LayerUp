"use client";

import { useCallback } from "react";
import { useFavorites } from "./favorites-provider";

export function useProductFavorite(productId: number) {
  const { ids, savingIds, toggle } = useFavorites();
  const toggleFavorite = useCallback(() => toggle(productId), [productId, toggle]);
  return { favorito: ids.includes(productId), saving: savingIds.includes(productId), toggleFavorite };
}
