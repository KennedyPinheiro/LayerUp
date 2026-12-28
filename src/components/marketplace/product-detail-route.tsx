"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ProductDetailView from "./product-detail-view";
import type { Product } from "@/lib/products";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { mapearProdutoBanco, type ProdutoBanco } from "@/lib/catalog";

export default function ProductDetailRoute({ id, initialProduct }: { id: number; initialProduct?: Product }) {
  const [product, setProduct] = useState<Product | undefined>(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);

  useEffect(() => {
    let active = true;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("layerup-vendedor-produtos") ?? "[]");
      if (Array.isArray(saved)) {
        const found = saved.find((item) => item && item.id === id && item.visivel !== false);
        const entryExists = saved.some((item) => item && item.id === id);
        if (found) setProduct(found as Product);
        else if (entryExists) setProduct(undefined);
      }
    } catch {
      localStorage.removeItem("layerup-vendedor-produtos");
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      void supabase.from("produtos").select("*").eq("id", id).eq("visivel", true).maybeSingle().then(({ data, error }) => {
        if (!active) return;
        if (!error) setProduct(data ? mapearProdutoBanco(data as ProdutoBanco) : undefined);
        setLoading(false);
      }).catch(() => { if (active) setLoading(false); });
    } else {
      setLoading(false);
    }
    return () => { active = false; };
  }, [id]);

  if (product) return <ProductDetailView produto={product} />;
  return <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", bgcolor: "background.default", p: 3 }}><Stack spacing={1.5} sx={{ alignItems: "center", textAlign: "center" }}>{loading ? <CircularProgress size={24} /> : <><Typography variant="h5" fontWeight={800}>Produto indisponível</Typography><Typography color="text.secondary">Este produto não está visível na loja.</Typography><Button component={Link} href="/" startIcon={<ArrowBackRounded />}>Voltar à loja</Button></>}</Stack></Box>;
}
