"use client";

import { Fragment } from "react";
import { useEffect, useState } from "react";
import ArrowDownwardRounded from "@mui/icons-material/ArrowDownwardRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import RadioButtonCheckedRounded from "@mui/icons-material/RadioButtonCheckedRounded";
import RadioButtonUncheckedRounded from "@mui/icons-material/RadioButtonUncheckedRounded";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

const etapas = [
  { nome: "Aguardando orçamento", detalhe: "Vendedor analisa a ideia" },
  { nome: "Aceito", detalhe: "Preço e detalhes definidos" },
  { nome: "Em produção", detalhe: "Sua peça está sendo feita" },
  { nome: "Concluído", detalhe: "Pronto para combinar entrega" },
];

export default function OrderStatusPreview() {
  const [etapaAtual, setEtapaAtual] = useState(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setEtapaAtual((current) => (current + 1) % etapas.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Paper className="layerup-enter" variant="outlined" sx={{ mt: 2, p: { xs: 2, sm: 2.7 }, borderRadius: { xs: "18px", sm: "22px" }, overflow: "hidden" }}>
      <Box sx={{ mb: 2.2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 750 }}>Da ideia à entrega</Typography>
        <Typography variant="caption" color="text.secondary">Etapas de uma encomenda personalizada</Typography>
      </Box>
      <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { xs: "stretch", md: "center" }, gap: { xs: .4, md: 1.1 } }}>
        {etapas.map((etapa, index) => (
          <Fragment key={etapa.nome}>
            <Stack direction="row" spacing={1} sx={{ boxSizing: "border-box", flex: "1 1 0", minWidth: 0, minHeight: 76, p: { xs: 1.4, sm: 1.6 }, borderRadius: "14px", border: 1, borderColor: etapaAtual === index ? "primary.main" : "divider", bgcolor: etapaAtual === index ? "action.selected" : "background.paper", boxShadow: etapaAtual === index ? "inset 0 0 0 1px rgba(126,91,207,.08)" : "none", alignItems: "center", transition: "border-color 350ms ease, background-color 350ms ease, box-shadow 350ms ease, transform 350ms ease", transform: etapaAtual === index ? "translateY(-2px)" : "none" }}>
              <Box sx={{ width: 30, height: 30, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", bgcolor: etapaAtual === index ? "primary.main" : "action.hover", color: etapaAtual === index ? "primary.contrastText" : "text.disabled", transition: "background-color 350ms ease, color 350ms ease, transform 350ms ease", transform: etapaAtual === index ? "scale(1.06)" : "scale(1)" }}>
                {etapaAtual === index ? <RadioButtonCheckedRounded sx={{ fontSize: 16 }} /> : <RadioButtonUncheckedRounded sx={{ fontSize: 16 }} />}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                <Typography variant="body2" sx={{ fontWeight: 750, lineHeight: 1.35, color: etapaAtual === index ? "primary.main" : "text.primary", transition: "color 350ms ease" }}>{etapa.nome}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: .25, fontSize: 11, lineHeight: 1.4, overflowWrap: "anywhere" }}>{etapa.detalhe}</Typography>
              </Box>
            </Stack>
            {index < etapas.length - 1 && (
              <Box aria-hidden="true" sx={{ width: { md: 24 }, height: { xs: 25, md: "auto" }, flexShrink: 0, display: "grid", placeItems: "center", color: "primary.main", ml: { xs: 2, md: 0 } }}>
                <ArrowForwardRounded className="layerup-step-arrow" sx={{ display: { xs: "none", md: "block" }, fontSize: 21 }} />
                <ArrowDownwardRounded className="layerup-step-arrow" sx={{ display: { xs: "block", md: "none" }, fontSize: 20 }} />
              </Box>
            )}
          </Fragment>
        ))}
      </Box>
    </Paper>
  );
}
