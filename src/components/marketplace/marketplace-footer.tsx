"use client";

import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import { useThemeMode } from "@/components/theme/theme-mode-provider";
import LegalDocumentDialog, { type LegalDocument } from "./legal-document-dialog";
import { useState } from "react";

export default function MarketplaceFooter() {
  const { mode } = useThemeMode();
  const [legalDocument, setLegalDocument] = useState<LegalDocument | null>(null);
  return (
    <Box component="footer" sx={{ mt: "auto", flexShrink: 0, bgcolor: "background.paper", borderTop: 1, borderColor: "divider" }}>
      <Container maxWidth={false} sx={{ width: "100%", px: { xs: 1.8, sm: 3, md: 4, lg: 5, xl: 7 }, minHeight: { xs: 48, sm: 52 }, py: { xs: 1.5, sm: 1 }, display: "flex", flexDirection: { xs: "column", sm: "row" }, alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between", gap: { xs: 1.2, sm: 2 } }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Box aria-label="LayerUp" sx={{ position: "relative", width: 84, height: 24, borderRadius: 1.2, overflow: "hidden", flexShrink: 0 }}>
            <Box component="img" src={mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"} alt="Logo LayerUp" sx={{ position: "absolute", width: 92, maxWidth: "none", height: "auto", left: -4, top: -4.4, mixBlendMode: mode === "light" ? "multiply" : "normal" }} />
          </Box>
          <Typography variant="body2" sx={{ fontWeight: 650, fontSize: { xs: ".68rem", sm: ".78rem" }, lineHeight: 1.35 }}>© 2026 · Impressão 3D com personalidade</Typography>
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 1, sm: 1.8 }} sx={{ alignItems: { xs: "flex-start", sm: "center" }, minWidth: 0 }}>
          <Stack direction="row" spacing={{ xs: 2, sm: 1.5 }} sx={{ alignItems: "center", whiteSpace: "nowrap" }}>
            <Typography component="button" type="button" onClick={() => setLegalDocument("terms")} variant="caption" sx={{ p: 0, border: 0, bgcolor: "transparent", color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", font: "inherit", fontWeight: 650 }}>Termos de Uso</Typography>
            <Typography component="button" type="button" onClick={() => setLegalDocument("privacy")} variant="caption" sx={{ p: 0, border: 0, bgcolor: "transparent", color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", font: "inherit", fontWeight: 650 }}>Privacidade</Typography>
          </Stack>
          <Stack direction="row" spacing={.8} sx={{ alignItems: "flex-start", minWidth: 0, px: { xs: 1.1, sm: 0 }, py: { xs: .8, sm: 0 }, borderRadius: 1.8, bgcolor: { xs: "action.hover", sm: "transparent" }, color: "text.secondary" }}>
            <PaymentsOutlined sx={{ fontSize: 17, mt: { xs: .1, sm: 0 }, color: "primary.main", flexShrink: 0 }} />
            <Typography variant="caption" sx={{ fontSize: { xs: ".68rem", sm: ".72rem" }, lineHeight: 1.45, overflowWrap: "anywhere" }}>
              <Box component="span" sx={{ fontWeight: 700, color: "text.primary" }}>Pagamento presencial</Box>
              <Box component="span" sx={{ display: { xs: "block", sm: "inline" } }}><Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}> · </Box>combinado na retirada ou entrega</Box>
            </Typography>
          </Stack>
        </Stack>
      </Container>
      <LegalDocumentDialog open={Boolean(legalDocument)} document={legalDocument ?? "terms"} onClose={() => setLegalDocument(null)} onDocumentChange={setLegalDocument} />
    </Box>
  );
}
