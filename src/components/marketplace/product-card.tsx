"use client";

import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import FavoriteBorderRounded from "@mui/icons-material/FavoriteBorderRounded";
import FavoriteRounded from "@mui/icons-material/FavoriteRounded";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Product } from "@/lib/products";
import ProductArt from "./product-art";
import { urlImagemProduto } from "@/lib/product-images";
import { useProductFavorite } from "./use-product-favorite";

type ProductCardProps = { produto: Product; onAdicionar: (produto: Product) => void };

const moeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

export default function ProductCard({ produto, onAdicionar }: ProductCardProps) {
  const { favorito, saving, toggleFavorite } = useProductFavorite(produto.id);
  return (
    <Card sx={{ p: 1.5, height: "100%", borderRadius: "22px", overflow: "hidden", transition: "transform .2s, box-shadow .2s", "&:hover": { transform: "translateY(-4px)", boxShadow: "0 18px 42px rgba(48, 33, 75, .09)" } }}>
      <Box sx={{ position: "relative" }}>
        <Link href={`/produto/${produto.id}`} aria-label={`Ver detalhes de ${produto.nome}`} style={{ display: "block", borderRadius: 12, overflow: "hidden" }}>
          {produto.imagens?.[0]
            ? <Box component="img" src={urlImagemProduto(produto.imagens[0])} alt={produto.nome} sx={{ display: "block", width: "100%", aspectRatio: "1.2 / 1", objectFit: "cover", borderRadius: 3 }} />
            : <ProductArt kind={produto.kind} />}
        </Link>
        {produto.tag && <Chip label={produto.tag} size="small" color="primary" sx={{ position: "absolute", top: 12, left: 12, fontWeight: 700 }} />}
        <IconButton aria-label={favorito ? "Remover dos favoritos" : "Adicionar aos favoritos"} aria-pressed={favorito} disabled={saving} onClick={() => void toggleFavorite()} size="small" sx={{ position: "absolute", top: 9, right: 9, bgcolor: favorito ? "rgba(255,255,255,.96)" : "background.paper", color: favorito ? "error.main" : "text.secondary", boxShadow: favorito ? "0 3px 12px rgba(220, 38, 76, .22)" : "0 3px 10px rgba(30,20,45,.08)", transition: "transform .18s, color .18s, box-shadow .18s", "&:hover": { bgcolor: "background.paper", color: "error.main", transform: "scale(1.08)" } }}>
          {favorito ? <FavoriteRounded fontSize="small" /> : <FavoriteBorderRounded fontSize="small" />}
        </IconButton>
      </Box>
      <CardContent sx={{ px: 1, pt: 1.4, pb: "8px !important" }}>
        <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: ".04em" }}>{produto.categoria}</Typography>
        <Typography component={Link} href={`/produto/${produto.id}`} variant="subtitle1" sx={{ display: "block", color: "text.primary", textDecoration: "none", fontWeight: 700, mt: 0.3, lineHeight: 1.35, minHeight: 44, "&:hover": { color: "primary.main" } }}>{produto.nome}</Typography>
        <Stack direction="row" spacing={.55} sx={{ mt: .5, color: "text.secondary", alignItems: "center" }}>
          <Typography component="span" sx={{ color: "#e5a72d", fontSize: ".95rem", lineHeight: 1 }}>★</Typography>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.primary" }}>{produto.avaliacao.toFixed(1)}</Typography>
          <Typography variant="caption">({produto.quantidadeAvaliacoes})</Typography>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ mt: 1.3, minHeight: 25, alignItems: "baseline" }}>
          <Typography variant="h6" sx={{ fontSize: "1.08rem", fontWeight: 750 }}>{moeda(produto.precoDesconto ?? produto.preco)}</Typography>
          {produto.precoDesconto && <Typography variant="body2" color="text.secondary" sx={{ textDecoration: "line-through" }}>{moeda(produto.preco)}</Typography>}
        </Stack>
        <Button fullWidth variant="outlined" endIcon={<ArrowForwardRounded />} onClick={() => onAdicionar(produto)} sx={{ mt: 1.5, borderColor: "divider", borderRadius: 3, minHeight: 44 }}>
          Ver e escolher
        </Button>
      </CardContent>
    </Card>
  );
}
