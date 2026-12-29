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
    <Card sx={{ p: { xs: .8, sm: 1.5 }, height: "100%", borderRadius: { xs: 2.5, sm: "22px" }, overflow: "hidden", transition: "transform .2s, box-shadow .2s", "&:hover": { transform: { xs: "none", sm: "translateY(-4px)" }, boxShadow: "0 18px 42px rgba(48, 33, 75, .09)" } }}>
      <Box sx={{ position: "relative" }}>
        <Link href={`/produto/${produto.id}`} aria-label={`Ver detalhes de ${produto.nome}`} style={{ display: "block", borderRadius: 12, overflow: "hidden" }}>
          {produto.imagens?.[0]
            ? <Box component="img" src={urlImagemProduto(produto.imagens[0])} alt={produto.nome} sx={{ display: "block", width: "100%", aspectRatio: { xs: "1 / 1", sm: "1.2 / 1" }, objectFit: "cover", borderRadius: { xs: 2, sm: 3 } }} />
            : <ProductArt kind={produto.kind} />}
        </Link>
        {produto.tag && <Chip label={produto.tag} size="small" color="primary" sx={{ position: "absolute", top: { xs: 5, sm: 12 }, left: { xs: 5, sm: 12 }, height: { xs: 21, sm: 24 }, fontSize: { xs: ".62rem", sm: ".75rem" }, fontWeight: 700 }} />}
        <IconButton aria-label={favorito ? "Remover dos favoritos" : "Adicionar aos favoritos"} aria-pressed={favorito} disabled={saving} onClick={() => void toggleFavorite()} size="small" sx={{ position: "absolute", top: { xs: 4, sm: 9 }, right: { xs: 4, sm: 9 }, width: { xs: 29, sm: 34 }, height: { xs: 29, sm: 34 }, bgcolor: favorito ? "rgba(255,255,255,.96)" : "background.paper", color: favorito ? "error.main" : "text.secondary", boxShadow: favorito ? "0 3px 12px rgba(220, 38, 76, .22)" : "0 3px 10px rgba(30,20,45,.08)", transition: "transform .18s, color .18s, box-shadow .18s", "&:hover": { bgcolor: "background.paper", color: "error.main", transform: "scale(1.08)" } }}>
          {favorito ? <FavoriteRounded fontSize="small" /> : <FavoriteBorderRounded fontSize="small" />}
        </IconButton>
      </Box>
      <CardContent sx={{ px: { xs: .35, sm: 1 }, pt: { xs: .8, sm: 1.4 }, pb: "4px !important" }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", sm: "block" }, letterSpacing: ".04em" }}>{produto.categoria}</Typography>
        <Typography component={Link} href={`/produto/${produto.id}`} variant="subtitle1" sx={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", color: "text.primary", textDecoration: "none", fontWeight: 700, mt: { xs: 0, sm: 0.3 }, lineHeight: 1.3, minHeight: { xs: 34, sm: 44 }, fontSize: { xs: ".79rem", sm: "1rem" }, "&:hover": { color: "primary.main" } }}>{produto.nome}</Typography>
        <Stack direction="row" spacing={.4} sx={{ mt: .35, color: "text.secondary", alignItems: "center" }}>
          <Typography component="span" sx={{ color: "#e5a72d", fontSize: { xs: ".8rem", sm: ".95rem" }, lineHeight: 1 }}>★</Typography>
          <Typography variant="caption" sx={{ fontSize: { xs: ".64rem", sm: ".75rem" }, fontWeight: 700, color: "text.primary" }}>{produto.avaliacao.toFixed(1)}</Typography>
          <Typography variant="caption" sx={{ fontSize: { xs: ".62rem", sm: ".75rem" } }}>({produto.quantidadeAvaliacoes})</Typography>
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 0, sm: 1 }} sx={{ mt: { xs: .65, sm: 1.3 }, minHeight: { xs: 31, sm: 25 }, alignItems: { xs: "flex-start", sm: "baseline" }, justifyContent: "center" }}>
          <Typography variant="h6" sx={{ fontSize: { xs: ".88rem", sm: "1.08rem" }, lineHeight: 1.2, fontWeight: 750, whiteSpace: "nowrap" }}>{moeda(produto.precoDesconto ?? produto.preco)}</Typography>
          {produto.precoDesconto && <Typography variant="body2" color="text.secondary" sx={{ display: { xs: "none", sm: "block" }, textDecoration: "line-through" }}>{moeda(produto.preco)}</Typography>}
        </Stack>
        <Button fullWidth variant="outlined" endIcon={<ArrowForwardRounded />} onClick={() => onAdicionar(produto)} sx={{ mt: { xs: .8, sm: 1.5 }, borderColor: "divider", borderRadius: { xs: 2, sm: 3 }, minHeight: { xs: 34, sm: 44 }, px: { xs: .4, sm: 1.5 }, fontSize: { xs: ".65rem", sm: ".875rem" }, "& .MuiButton-endIcon": { ml: { xs: .3, sm: 1 }, mr: 0 }, "& .MuiSvgIcon-root": { fontSize: { xs: 15, sm: 19 } } }}>
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>Ver e escolher</Box><Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>Ver produto</Box>
        </Button>
      </CardContent>
    </Card>
  );
}
