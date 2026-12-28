"use client";

import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import Box from "@mui/material/Box";
import Badge from "@mui/material/Badge";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import OutlinedInput from "@mui/material/OutlinedInput";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useThemeMode } from "@/components/theme/theme-mode-provider";

type MarketplaceHeaderProps = {
  quantidadeNoCarrinho: number;
  busca: string;
  onBuscaChange: (value: string) => void;
};

export default function MarketplaceHeader({ quantidadeNoCarrinho, busca, onBuscaChange }: MarketplaceHeaderProps) {
  const { mode, toggleMode } = useThemeMode();

  return (
    <Box component="header" sx={{ position: "sticky", top: 0, zIndex: 10, bgcolor: "background.default", borderBottom: 1, borderColor: "divider", backdropFilter: "blur(18px)" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, height: { xs: 64, sm: 76 }, gap: { xs: 1, sm: 2 } }}>
        <Stack direction="row" spacing={1.15} alignItems="center" sx={{ flexShrink: 0 }}>
          <Box sx={{ width: 38, height: 38, borderRadius: 2.5, display: "grid", placeItems: "center", bgcolor: "primary.main", color: "primary.contrastText", fontWeight: 900, letterSpacing: "-.1em", fontSize: 17 }}>L<span>U</span></Box>
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: "-.05em", display: { xs: "none", sm: "block" } }}>layer<span style={{ color: "#8b6ae1" }}>up</span></Typography>
        </Stack>

        <OutlinedInput
          value={busca}
          onChange={(event) => onBuscaChange(event.target.value)}
          placeholder="O que você está procurando?"
          size="small"
          startAdornment={<InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment>}
          sx={{ flex: 1, minWidth: 0, width: { sm: 330, md: 410 }, maxWidth: { sm: 460, lg: 620 }, mx: { sm: 2, lg: 5 }, borderRadius: 3, bgcolor: "background.paper", "& fieldset": { borderColor: "divider" }, "& input": { py: { xs: 1, sm: 1.15 }, fontSize: { xs: ".82rem", sm: ".9rem" } } }}
          inputProps={{ "aria-label": "Buscar produtos" }}
        />

        <Stack direction="row" spacing={{ xs: 0, sm: 1 }} alignItems="center" sx={{ flexShrink: 0 }}>
          <IconButton aria-label={mode === "light" ? "Ativar modo escuro" : "Ativar modo claro"} onClick={toggleMode} sx={{ color: "text.primary" }}>
            {mode === "light" ? <DarkModeRounded /> : <LightModeRounded />}
          </IconButton>
          <IconButton aria-label={`Carrinho com ${quantidadeNoCarrinho} itens`} sx={{ color: "text.primary" }}>
            <Badge badgeContent={quantidadeNoCarrinho} color="primary"><ShoppingBagOutlined /></Badge>
          </IconButton>
          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1, pl: 1.5, ml: 0.5, borderLeft: 1, borderColor: "divider" }}>
            <Box sx={{ width: 34, height: 34, borderRadius: "50%", bgcolor: "secondary.main", color: "primary.main", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 800 }}>L</Box>
            <Typography variant="body2" sx={{ fontWeight: 650 }}>Minha conta</Typography>
          </Box>
        </Stack>
      </Stack>
    </Box>
  );
}
