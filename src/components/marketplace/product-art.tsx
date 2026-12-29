import Box from "@mui/material/Box";

type ProductKind = "vaso" | "luminaria" | "organizador" | "suporte" | "chaveiro" | "action_figure" | "luminaria_personalizada" | "kit_natalino";
type ProductArtProps = { kind: ProductKind; variant?: "card" | "detail" | "mini"; imageIndex?: number };

const palettes = {
  vaso: { background: "linear-gradient(145deg, #f0e9ff, #ddd0fb)", body: "#8c6ed8", detail: "#b8a2ed" },
  luminaria: { background: "linear-gradient(145deg, #f9edf0, #edd9e8)", body: "#b6789f", detail: "#f3d7c9" },
  organizador: { background: "linear-gradient(145deg, #e7eff0, #cadcde)", body: "#75969a", detail: "#b7d0d0" },
  suporte: { background: "linear-gradient(145deg, #f8efdf, #eddcc1)", body: "#b58d59", detail: "#ddc69e" },
  chaveiro: { background: "linear-gradient(145deg, #eff2ff, #d7dafa)", body: "#6376c4", detail: "#adb9f0" },
  action_figure: { background: "linear-gradient(145deg, #f1eaff, #d9cef0)", body: "#66508e", detail: "#b6a4d7" },
  luminaria_personalizada: { background: "linear-gradient(145deg, #fff2e4, #efdbbf)", body: "#b47c48", detail: "#f2d1a8" },
  kit_natalino: { background: "linear-gradient(145deg, #e8f5f0, #c8e5dc)", body: "#f7faf8", detail: "#e7f1ec" },
};

export default function ProductArt({ kind, variant = "card", imageIndex = 0 }: ProductArtProps) {
  const colors = palettes[kind];
  const isLamp = kind === "luminaria" || kind === "luminaria_personalizada";
  const isSmall = kind === "chaveiro";
  const isFigure = kind === "action_figure";
  const isHoliday = kind === "kit_natalino";
  const objectTransform = [
    kind === "suporte" ? "rotate(-5deg)" : "",
    imageIndex === 1 ? "rotate(7deg) scale(.96)" : imageIndex === 2 ? "rotate(-7deg) scale(1.03)" : "",
  ].filter(Boolean).join(" ") || "none";

  return (
    <Box
      aria-hidden="true"
      sx={{
        height: variant === "detail" ? { xs: 330, sm: 430, lg: 520 } : variant === "mini" ? 92 : { xs: 150, sm: "clamp(170px, 15vw, 245px)" },
        position: "relative",
        overflow: "hidden",
        borderRadius: variant === "detail" ? { xs: 3, sm: 4 } : 3,
        background: colors.background,
        filter: imageIndex === 1 ? "saturate(.92) brightness(.98)" : imageIndex === 2 ? "saturate(1.06) brightness(1.02)" : "none",
        display: "grid",
        placeItems: "center",
        "&::before": {
          content: '""',
          position: "absolute",
          width: 132,
          height: 132,
          borderRadius: "50%",
          background: "rgba(255,255,255,.3)",
          top: -46,
          right: -28,
        },
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: variant === "detail" ? { xs: isLamp ? 120 : isSmall ? 112 : 150, sm: isLamp ? 155 : isSmall ? 138 : 190 } : variant === "mini" ? (isLamp ? 47 : isSmall ? 50 : 58) : { xs: isLamp ? 76 : isSmall ? 84 : 92, sm: isLamp ? 92 : isSmall ? 100 : 112 },
          height: variant === "detail" ? { xs: isLamp ? 165 : isSmall ? 112 : 160, sm: isLamp ? 210 : isSmall ? 138 : 200 } : variant === "mini" ? (isLamp ? 68 : isSmall ? 50 : 65) : { xs: isLamp ? 104 : isSmall ? 70 : 100, sm: isLamp ? 128 : isSmall ? 82 : 124 },
          mt: 2,
          borderRadius: kind === "vaso" ? "12px 12px 35px 35px" : kind === "organizador" ? 3 : kind === "chaveiro" ? "50%" : kind === "action_figure" ? "30% 30% 18% 18%" : isHoliday ? "50% 50% 38% 38%" : "18px 18px 24px 24px",
          background: isHoliday ? `linear-gradient(110deg, ${colors.detail}, ${colors.body} 68%)` : `linear-gradient(110deg, ${colors.detail}, ${colors.body} 68%)`,
          boxShadow: "0 18px 24px rgba(45, 31, 70, .16), inset 7px 0 13px rgba(255,255,255,.26), inset -8px 0 14px rgba(38,24,58,.12)",
          transform: objectTransform,
          "&::before": {
            content: '""',
            position: "absolute",
            left: "50%",
            top: kind === "vaso" || isFigure || isHoliday ? -18 : 10,
            transform: "translateX(-50%)",
            width: kind === "vaso" ? 83 : isFigure || isHoliday ? 46 : 60,
            height: kind === "vaso" ? 18 : isFigure || isHoliday ? 46 : 48,
            borderRadius: "50%",
            background: kind === "vaso" ? "#5e478f" : isHoliday ? "#fff" : isFigure ? colors.body : "rgba(255,255,255,.38)",
            border: "2px solid rgba(255,255,255,.32)",
          },
          "&::after": {
            content: '""',
            position: "absolute",
            left: 8,
            right: 8,
            top: isHoliday ? "42%" : "28%",
            height: isHoliday ? 8 : 2,
            background: isHoliday ? "#c84d5c" : "rgba(255,255,255,.24)",
            boxShadow: isHoliday ? "0 6px rgba(255,255,255,.9)" : "0 10px rgba(255,255,255,.18), 0 20px rgba(255,255,255,.15), 0 30px rgba(255,255,255,.12), 0 40px rgba(255,255,255,.1)",
          },
        }}
      />
      <Box sx={{ position: "absolute", bottom: variant === "detail" ? 55 : variant === "mini" ? 10 : 20, width: variant === "detail" ? 230 : variant === "mini" ? 78 : 142, height: 16, borderRadius: "50%", bgcolor: "rgba(73,54,103,.13)", filter: "blur(8px)" }} />
    </Box>
  );
}
