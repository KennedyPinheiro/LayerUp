import Box from "@mui/material/Box";

type ProductArtProps = { kind: "vaso" | "luminaria" | "organizador" | "suporte"; variant?: "card" | "detail" | "mini"; imageIndex?: number };

const palettes = {
  vaso: { background: "linear-gradient(145deg, #f0e9ff, #ddd0fb)", body: "#8c6ed8", detail: "#b8a2ed" },
  luminaria: { background: "linear-gradient(145deg, #f9edf0, #edd9e8)", body: "#b6789f", detail: "#f3d7c9" },
  organizador: { background: "linear-gradient(145deg, #e7eff0, #cadcde)", body: "#75969a", detail: "#b7d0d0" },
  suporte: { background: "linear-gradient(145deg, #f8efdf, #eddcc1)", body: "#b58d59", detail: "#ddc69e" },
};

export default function ProductArt({ kind, variant = "card", imageIndex = 0 }: ProductArtProps) {
  const colors = palettes[kind];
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
          width: variant === "detail" ? { xs: kind === "luminaria" ? 120 : 150, sm: kind === "luminaria" ? 155 : 190 } : variant === "mini" ? (kind === "luminaria" ? 47 : 58) : { xs: kind === "luminaria" ? 76 : 92, sm: kind === "luminaria" ? 92 : 112 },
          height: variant === "detail" ? { xs: kind === "luminaria" ? 165 : 160, sm: kind === "luminaria" ? 210 : 200 } : variant === "mini" ? (kind === "luminaria" ? 68 : 65) : { xs: kind === "luminaria" ? 104 : 100, sm: kind === "luminaria" ? 128 : 124 },
          mt: 2,
          borderRadius: kind === "vaso" ? "12px 12px 35px 35px" : kind === "organizador" ? 3 : "18px 18px 24px 24px",
          background: `linear-gradient(110deg, ${colors.detail}, ${colors.body} 68%)`,
          boxShadow: "0 18px 24px rgba(45, 31, 70, .16), inset 7px 0 13px rgba(255,255,255,.26), inset -8px 0 14px rgba(38,24,58,.12)",
          transform: objectTransform,
          "&::before": {
            content: '""',
            position: "absolute",
            left: "50%",
            top: kind === "vaso" ? -5 : 10,
            transform: "translateX(-50%)",
            width: kind === "vaso" ? 83 : 60,
            height: kind === "vaso" ? 18 : 48,
            borderRadius: "50%",
            background: kind === "vaso" ? "#5e478f" : "rgba(255,255,255,.38)",
            border: "2px solid rgba(255,255,255,.32)",
          },
          "&::after": {
            content: '""',
            position: "absolute",
            left: 8,
            right: 8,
            top: "28%",
            height: "2px",
            background: "rgba(255,255,255,.24)",
            boxShadow: "0 10px rgba(255,255,255,.18), 0 20px rgba(255,255,255,.15), 0 30px rgba(255,255,255,.12), 0 40px rgba(255,255,255,.1)",
          },
        }}
      />
      <Box sx={{ position: "absolute", bottom: variant === "detail" ? 55 : variant === "mini" ? 10 : 20, width: variant === "detail" ? 230 : variant === "mini" ? 78 : 142, height: 16, borderRadius: "50%", bgcolor: "rgba(73,54,103,.13)", filter: "blur(8px)" }} />
    </Box>
  );
}
