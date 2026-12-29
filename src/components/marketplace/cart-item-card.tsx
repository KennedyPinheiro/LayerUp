import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import RemoveRounded from "@mui/icons-material/RemoveRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Checkbox from "@mui/material/Checkbox";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ProductArt from "./product-art";
import type { Product } from "@/lib/products";
import { urlImagemProduto } from "@/lib/product-images";
import ProductColorSwatch from "./product-color-swatch";

const moeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

type CartItemCardProps = {
  produto: Product;
  quantidade: number;
  cor?: string;
  selecionado: boolean;
  onSelecionar: (selecionado: boolean) => void;
  onQuantidadeChange: (quantidade: number) => void;
  onRemover: () => void;
};

export default function CartItemCard({ produto, quantidade, cor, selecionado, onSelecionar, onQuantidadeChange, onRemover }: CartItemCardProps) {
  const preco = produto.precoDesconto ?? produto.preco;

  return (
    <Card variant="outlined" sx={{ p: { xs: 1.2, sm: 1.7 }, borderRadius: { xs: 2.25, sm: 2.5 }, borderColor: selecionado ? "primary.main" : "divider", transition: "border-color .2s, box-shadow .2s", boxShadow: selecionado ? "0 0 0 1px rgba(108, 76, 160, .16)" : "none" }}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "38px 68px minmax(0, 1fr)", sm: "42px 96px minmax(0, 1fr)" }, alignItems: "center", gap: { xs: 1, sm: 1.8 } }}>
        <Checkbox checked={selecionado} onChange={(event) => onSelecionar(event.target.checked)} slotProps={{ input: { "aria-label": `Selecionar ${produto.nome}` } }} sx={{ p: .5 }} />
        <Box sx={{ width: "100%", aspectRatio: "1", borderRadius: 2, overflow: "hidden", bgcolor: "action.hover" }}>{produto.imagens?.[0] ? <Box component="img" src={urlImagemProduto(produto.imagens[0])} alt={produto.nome} sx={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ProductArt kind={produto.kind} variant="mini" />}</Box>
        <Box sx={{ minWidth: 0, py: .2 }}>
          <Typography variant="caption" color="text.secondary">{produto.categoria}</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 750, lineHeight: 1.3, overflowWrap: "anywhere" }}>{produto.nome}</Typography>
          {cor && <Stack direction="row" spacing={.65} sx={{ alignItems: "center", mt: .45 }}><ProductColorSwatch color={cor} size={17} /><Typography variant="caption" color="text.secondary">Cor: {cor}</Typography></Stack>}
          <Stack direction="row" spacing={.8} useFlexGap sx={{ alignItems: "baseline", flexWrap: "wrap", mt: .6 }}>
            <Typography variant="body2" sx={{ fontWeight: 750 }}>{moeda(preco)} <Box component="span" sx={{ color: "text.secondary", fontWeight: 500 }}>/ unidade</Box></Typography>
            {produto.precoDesconto && <Typography variant="caption" color="text.secondary" sx={{ textDecoration: "line-through" }}>{moeda(produto.preco)}</Typography>}
          </Stack>
        </Box>
      </Box>

      <Stack direction={{ xs: "row", sm: "row" }} sx={{ mt: 1.35, pt: 1.2, borderTop: 1, borderColor: "divider", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
        <Stack direction="row" spacing={.75} sx={{ alignItems: "center" }}>
          <Typography variant="caption" color="text.secondary">Quantidade</Typography>
          <Stack direction="row" sx={{ alignItems: "center", border: 1, borderColor: "divider", borderRadius: 2.5, height: 38, bgcolor: "background.paper" }}>
            <IconButton size="small" aria-label={`Diminuir quantidade de ${produto.nome}`} onClick={() => onQuantidadeChange(quantidade - 1)}><RemoveRounded sx={{ fontSize: 17 }} /></IconButton>
            <Typography variant="body2" sx={{ minWidth: 24, textAlign: "center", fontWeight: 750 }}>{quantidade}</Typography>
            <IconButton size="small" aria-label={`Aumentar quantidade de ${produto.nome}`} onClick={() => onQuantidadeChange(quantidade + 1)}><AddRounded sx={{ fontSize: 17 }} /></IconButton>
          </Stack>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", ml: "auto" }}>
          <Box sx={{ textAlign: "right", minWidth: 88 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>Subtotal do item</Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.25 }}>{moeda(preco * quantidade)}</Typography>
          </Box>
          <Button size="small" variant="outlined" color="inherit" onClick={onRemover} startIcon={<DeleteOutlineRounded />} sx={{ borderRadius: 2.5, minWidth: 0, px: 1.2, color: "text.secondary", borderColor: "divider", "&:hover": { color: "error.main", borderColor: "error.main" } }}>Remover</Button>
        </Stack>
      </Stack>
    </Card>
  );
}
