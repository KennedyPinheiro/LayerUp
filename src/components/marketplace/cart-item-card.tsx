import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import RemoveRounded from "@mui/icons-material/RemoveRounded";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ProductArt from "./product-art";
import type { Product } from "@/lib/products";

const moeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

type CartItemCardProps = {
  produto: Product;
  quantidade: number;
  cor?: string;
  onQuantidadeChange: (quantidade: number) => void;
  onRemover: () => void;
};

export default function CartItemCard({ produto, quantidade, cor, onQuantidadeChange, onRemover }: CartItemCardProps) {
  const preco = produto.precoDesconto ?? produto.preco;

  return (
    <Card className="layerup-enter" sx={{ p: { xs: 1.2, sm: 1.6 }, borderRadius: 3.5 }}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "76px minmax(0, 1fr)", sm: "104px minmax(0, 1fr) auto" }, alignItems: "center", gap: { xs: 1.3, sm: 2 } }}>
        <Box sx={{ borderRadius: 2.5, overflow: "hidden" }}><ProductArt kind={produto.kind} variant="mini" /></Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary">{produto.categoria}</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 750, lineHeight: 1.3 }}>{produto.nome}</Typography>
          {cor && <Typography variant="caption" color="text.secondary">Cor: {cor}</Typography>}
          <Stack direction="row" spacing={.8} useFlexGap sx={{ alignItems: "baseline", flexWrap: "wrap", mt: .6 }}>
            <Typography variant="body2" fontWeight={750}>{moeda(preco)}</Typography>
            {produto.precoDesconto && <Typography variant="caption" color="text.secondary" sx={{ textDecoration: "line-through" }}>{moeda(produto.preco)}</Typography>}
          </Stack>
        </Box>
        <Stack direction={{ xs: "row", sm: "column" }} sx={{ gridColumn: { xs: "2", sm: "auto" }, justifyContent: { xs: "space-between", sm: "center" }, alignItems: { xs: "center", sm: "flex-end" }, gap: { xs: 1, sm: .9 }, minWidth: { sm: 135 } }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{moeda(preco * quantidade)}</Typography>
          <Stack direction="row" sx={{ alignItems: "center", border: 1, borderColor: "divider", borderRadius: 2.5, height: 36 }}>
            <IconButton size="small" aria-label={`Diminuir quantidade de ${produto.nome}`} onClick={() => onQuantidadeChange(quantidade - 1)}><RemoveRounded sx={{ fontSize: 16 }} /></IconButton>
            <Typography variant="body2" sx={{ minWidth: 22, textAlign: "center", fontWeight: 700 }}>{quantidade}</Typography>
            <IconButton size="small" aria-label={`Aumentar quantidade de ${produto.nome}`} onClick={() => onQuantidadeChange(quantidade + 1)}><AddRounded sx={{ fontSize: 16 }} /></IconButton>
          </Stack>
          <IconButton size="small" aria-label={`Remover ${produto.nome} do carrinho`} onClick={onRemover} sx={{ color: "text.secondary", display: { xs: "none", sm: "inline-flex" }, "&:hover": { color: "error.main" } }}><DeleteOutlineRounded fontSize="small" /></IconButton>
        </Stack>
      </Box>
      <Box sx={{ display: { xs: "flex", sm: "none" }, justifyContent: "flex-end", mt: .5 }}>
        <IconButton size="small" onClick={onRemover} aria-label={`Remover ${produto.nome} do carrinho`} sx={{ color: "text.secondary" }}><DeleteOutlineRounded fontSize="small" /></IconButton>
      </Box>
    </Card>
  );
}
