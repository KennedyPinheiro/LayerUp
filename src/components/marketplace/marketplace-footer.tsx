"use client";

import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useThemeMode } from "@/components/theme/theme-mode-provider";
import LegalDocumentDialog, { type LegalDocument } from "./legal-document-dialog";
import { useState } from "react";

export default function MarketplaceFooter() {
  const { mode } = useThemeMode();
  const [legalDocument, setLegalDocument] = useState<LegalDocument | null>(null);
  return (
    <Box component="footer" sx={{ mt: "auto", flexShrink: 0, bgcolor: "background.paper", borderTop: 1, borderColor: "divider" }}>
      <Container maxWidth={false} sx={{ width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, minHeight: { xs: 48, sm: 52 }, py: { xs: .7, sm: 1 }, display: "flex", flexDirection: { xs: "column", sm: "row" }, alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between", gap: { xs: .4, sm: 2 } }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Box aria-label="LayerUp" sx={{ position: "relative", width: 84, height: 24, borderRadius: 1.2, overflow: "hidden", flexShrink: 0 }}>
            <Box component="img" src={mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"} alt="Logo LayerUp" sx={{ position: "absolute", width: 92, maxWidth: "none", height: "auto", left: -4, top: -4.4, mixBlendMode: mode === "light" ? "multiply" : "normal" }} />
          </Box>
          <Typography variant="body2" sx={{ fontWeight: 650, fontSize: { xs: ".68rem", sm: ".78rem" }, lineHeight: 1.35 }}>© 2026 · Impressão 3D com personalidade</Typography>
        </Stack>
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
          <Typography component="button" type="button" onClick={() => setLegalDocument("terms")} variant="caption" sx={{ p: 0, border: 0, bgcolor: "transparent", color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", font: "inherit" }}>Termos de Uso</Typography>
          <Typography component="button" type="button" onClick={() => setLegalDocument("privacy")} variant="caption" sx={{ p: 0, border: 0, bgcolor: "transparent", color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", font: "inherit" }}>Privacidade</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: ".64rem", sm: ".72rem" }, lineHeight: 1.35 }}>Pagamento combinado presencialmente na retirada ou entrega.</Typography>
        </Stack>
      </Container>
      <LegalDocumentDialog open={Boolean(legalDocument)} document={legalDocument ?? "terms"} onClose={() => setLegalDocument(null)} onDocumentChange={setLegalDocument} />
    </Box>
  );
}
