import RadioButtonCheckedRounded from "@mui/icons-material/RadioButtonCheckedRounded";
import RadioButtonUncheckedRounded from "@mui/icons-material/RadioButtonUncheckedRounded";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

const etapas = [
  { nome: "Aguardando orçamento", detalhe: "Vendedor analisa a ideia", atual: true },
  { nome: "Aceito", detalhe: "Preço e detalhes definidos" },
  { nome: "Em produção", detalhe: "Sua peça está sendo feita" },
  { nome: "Concluído", detalhe: "Pronto para combinar entrega" },
];

export default function OrderStatusPreview() {
  return (
    <Paper variant="outlined" sx={{ mt: 2, p: { xs: 2, sm: 2.7 }, borderRadius: 4 }}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} gap={1.7}>
        <Box sx={{ flexShrink: 0 }}>
          <Typography variant="subtitle1" fontWeight={750}>Da ideia à entrega</Typography>
          <Typography variant="caption" color="text.secondary">Etapas de uma encomenda personalizada</Typography>
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, minmax(105px, 1fr))" }, gap: { xs: 1, sm: 1.5 }, width: { xs: "100%", sm: "auto" }, flex: { sm: 1 }, maxWidth: { sm: 680 } }}>
          {etapas.map((etapa, index) => (
            <Stack key={etapa.nome} direction="row" spacing={.8} alignItems="flex-start" sx={{ minWidth: 0 }}>
              <Box sx={{ color: etapa.atual ? "primary.main" : "text.disabled", lineHeight: 1, mt: .2 }}>
                {etapa.atual ? <RadioButtonCheckedRounded sx={{ fontSize: 17 }} /> : <RadioButtonUncheckedRounded sx={{ fontSize: 17 }} />}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ fontWeight: 750, display: "block", lineHeight: 1.35, color: etapa.atual ? "primary.main" : "text.primary" }}>{etapa.nome}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", md: "block" }, fontSize: 10, lineHeight: 1.35 }}>{etapa.detalhe}</Typography>
              </Box>
              {index < etapas.length - 1 && <Box sx={{ display: { xs: "none", sm: "block" }, height: 1, bgcolor: "divider", flex: 1, mt: 1, minWidth: 10 }} />}
            </Stack>
          ))}
        </Box>
      </Stack>
    </Paper>
  );
}
