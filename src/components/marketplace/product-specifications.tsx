import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import StraightenRounded from "@mui/icons-material/StraightenRounded";
import TextureRounded from "@mui/icons-material/TextureRounded";
import CategoryOutlined from "@mui/icons-material/CategoryOutlined";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Product } from "@/lib/products";

const iconStyle = { fontSize: 19, color: "primary.main" };

export default function ProductSpecifications({ produto }: { produto: Product }) {
  const especificacoes = [
    { rotulo: "Material", valor: produto.material, icon: <Inventory2Outlined sx={iconStyle} /> },
    { rotulo: "Dimensões", valor: produto.dimensoes, icon: <StraightenRounded sx={iconStyle} /> },
    { rotulo: "Acabamento", valor: produto.acabamento, icon: <TextureRounded sx={iconStyle} /> },
    { rotulo: "Categoria", valor: produto.categoria, icon: <CategoryOutlined sx={iconStyle} /> },
  ];

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.2, sm: 3 }, borderRadius: 4, height: "100%" }}>
      <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: "-.025em" }}>Detalhes do produto</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: .7, lineHeight: 1.75 }}>{produto.descricao}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.2, mt: 2.5 }}>
        {especificacoes.map((item) => (
          <Stack key={item.rotulo} direction="row" spacing={1.2} sx={{ p: 1.4, borderRadius: 3, bgcolor: "action.hover", minWidth: 0, alignItems: "center" }}>
            <Box sx={{ display: "grid", placeItems: "center", flexShrink: 0 }}>{item.icon}</Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>{item.rotulo}</Typography>
              <Typography variant="body2" sx={{ overflowWrap: "anywhere" , fontWeight: 700}}>{item.valor}</Typography>
            </Box>
          </Stack>
        ))}
      </Box>
      <Stack direction="row" spacing={1} sx={{ mt: 2.4, p: 1.5, borderRadius: 3, bgcolor: "secondary.main", color: "text.primary", alignItems: "center" }}>
        <Typography variant="body2" sx={{ lineHeight: 1.5 }}>Produzido em impressão 3D. Pequenas variações de textura fazem parte do processo.</Typography>
      </Stack>
    </Paper>
  );
}
