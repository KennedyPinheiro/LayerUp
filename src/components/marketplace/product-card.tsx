"use client";

import AddShoppingCartRounded from "@mui/icons-material/AddShoppingCartRounded";
import FavoriteBorderRounded from "@mui/icons-material/FavoriteBorderRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ProductArt from "./product-art";

export type Product = {
  id: number;
  nome: string;
  categoria: string;
  preco: number;
  precoDesconto?: number;
  kind: "vaso" | "luminaria" | "organizador" | "suporte";
  tag?: string;
};

type ProductCardProps = { produto: Product; onAdicionar: (produto: Product) => void };

const moeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

export default function ProductCard({ produto, onAdicionar }: ProductCardProps) {
  return (
    <Card sx={{ p: 1, height: "100%", borderRadius: 4, transition: "transform .2s, box-shadow .2s", "&:hover": { transform: "translateY(-4px)", boxShadow: "0 18px 42px rgba(48, 33, 75, .09)" } }}>
      <Box sx={{ position: "relative" }}>
        <ProductArt kind={produto.kind} />
        {produto.tag && <Chip label={produto.tag} size="small" color="primary" sx={{ position: "absolute", top: 12, left: 12, fontWeight: 700 }} />}
        <IconButton aria-label="Favoritar produto" size="small" sx={{ position: "absolute", top: 9, right: 9, bgcolor: "background.paper", "&:hover": { bgcolor: "background.paper", color: "primary.main" } }}>
          <FavoriteBorderRounded fontSize="small" />
        </IconButton>
      </Box>
      <CardContent sx={{ px: 1.1, pt: 1.8, pb: "8px !important" }}>
        <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: ".04em" }}>{produto.categoria}</Typography>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mt: 0.3, lineHeight: 1.35 }}>{produto.nome}</Typography>
        <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mt: 1.3, minHeight: 25 }}>
          <Typography variant="h6" sx={{ fontSize: "1.08rem", fontWeight: 750 }}>{moeda(produto.precoDesconto ?? produto.preco)}</Typography>
          {produto.precoDesconto && <Typography variant="body2" color="text.secondary" sx={{ textDecoration: "line-through" }}>{moeda(produto.preco)}</Typography>}
        </Stack>
        <Button fullWidth variant="outlined" startIcon={<AddShoppingCartRounded />} onClick={() => onAdicionar(produto)} sx={{ mt: 1.5, borderColor: "divider" }}>
          Adicionar
        </Button>
      </CardContent>
    </Card>
  );
}
