import CheckRounded from "@mui/icons-material/CheckRounded";
import Box from "@mui/material/Box";
import { productColorPreview } from "@/lib/product-colors";

type ProductColorSwatchProps = {
  color: string;
  selected?: boolean;
  onClick?: () => void;
  size?: number;
};

export default function ProductColorSwatch({ color, selected = false, onClick, size = 36 }: ProductColorSwatchProps) {
  return (
    <Box
      component="button"
      type="button"
      title={color}
      aria-label={`${color}${selected ? ", selecionada" : ""}`}
      aria-pressed={onClick ? selected : undefined}
      onClick={onClick}
      sx={{
        position: "relative",
        display: "inline-grid",
        placeItems: "center",
        flex: "0 0 auto",
        width: size,
        height: size,
        p: 0,
        borderRadius: 1.25,
        border: selected ? "2px solid" : "1px solid",
        borderColor: selected ? "primary.main" : "divider",
        background: productColorPreview(color),
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,.24)",
        cursor: onClick ? "pointer" : "default",
        transition: "transform .16s ease, box-shadow .16s ease, border-color .16s ease",
        "&:hover": onClick ? { transform: "translateY(-2px)", boxShadow: "0 4px 10px rgba(35,24,52,.18)" } : undefined,
        "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
      }}
    >
      {selected && <CheckRounded sx={{ fontSize: Math.max(15, size * .52), color: "#fff", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.8))" }} />}
    </Box>
  );
}
