"use client";

import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import DesignServicesRounded from "@mui/icons-material/DesignServicesRounded";
import TuneRounded from "@mui/icons-material/TuneRounded";
import ChatBubbleOutlineRounded from "@mui/icons-material/ChatBubbleOutlineRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export default function CustomOrderCard({ onSolicitar }: { onSolicitar: () => void }) {
  return (
    <Paper
      id="encomendas"
      className="layerup-enter"
      elevation={0}
      sx={{
        mt: { xs: 6, md: 8 }, p: { xs: 2.5, sm: 4, md: 5 }, overflow: "hidden", position: "relative",
        borderRadius: { xs: "20px", md: "26px" },
        background: (theme) => theme.palette.mode === "light" ? "linear-gradient(116deg, #eee8ff 0%, #f8f5ff 57%, #e5d9ff 100%)" : "linear-gradient(116deg, #302544 0%, #231e2c 57%, #40305b 100%)",
        border: 1, borderColor: "divider",
        "&::after": { content: '""', position: "absolute", width: 250, height: 250, borderRadius: "50%", right: { xs: -100, md: 70 }, top: -130, border: "1px solid", borderColor: "primary.main", opacity: .17, boxShadow: "0 0 0 28px rgba(126,91,207,.04), 0 0 0 58px rgba(126,91,207,.035)" },
      }}
    >
      <Box sx={{ position: "relative", zIndex: 1, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) auto" }, alignItems: "center", columnGap: { md: 5, lg: 9 }, rowGap: 3 }}>
        <Box sx={{ maxWidth: 680, minWidth: 0, overflowWrap: "anywhere" }}>
          <Stack direction="row" spacing={1} sx={{ color: "primary.main", mb: 1.3, alignItems: "center" }}>
            <DesignServicesRounded fontSize="small" />
            <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: ".1em" }}>Feito para você</Typography>
          </Stack>
          <Typography variant="h4" sx={{ fontSize: { xs: "1.7rem", sm: "2.2rem" }, fontWeight: 800, letterSpacing: "-.035em", lineHeight: 1.2, overflowWrap: "anywhere" }}>Tem uma ideia? A gente imprime.</Typography>
          <Typography color="text.secondary" sx={{ mt: 1.3, maxWidth: 510, lineHeight: 1.7, overflowWrap: "anywhere" }}>Conte o que você imaginou, envie as medidas e converse com o vendedor para combinar os detalhes e o preço.</Typography>
          <Stack direction="row" useFlexGap sx={{ mt: 2.5, flexWrap: "wrap", gap: 1 }}>
            <Stack direction="row" spacing={.7} sx={{ color: "text.secondary", alignItems: "center" }}><TuneRounded sx={{ fontSize: 17 }} /><Typography variant="caption">Dimensões sujeitas à área de impressão</Typography></Stack>
            <Typography variant="caption" color="text.secondary">·</Typography>
            <Stack direction="row" spacing={.7} sx={{ color: "text.secondary", alignItems: "center" }}><ChatBubbleOutlineRounded sx={{ fontSize: 17 }} /><Typography variant="caption">Conversa privada dentro da LayerUp</Typography></Stack>
          </Stack>
        </Box>
        <Button variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={onSolicitar} sx={{ justifySelf: { md: "end" }, minWidth: { sm: 220 }, width: { xs: "100%", sm: "auto" }, px: 2.4, py: 1.2, borderRadius: 3.2 }}>Solicitar encomenda</Button>
      </Box>
    </Paper>
  );
}
