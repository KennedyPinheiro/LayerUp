export const productColorPalette = [
  { nome: "Branco", valor: "#F5F5F5" },
  { nome: "Preto", valor: "#202027" },
  { nome: "Lilás", valor: "#B99AE8" },
  { nome: "Roxo", valor: "#7446A8" },
  { nome: "Rosa", valor: "#E88CAB" },
  { nome: "Vermelho", valor: "#D94C5C" },
  { nome: "Azul", valor: "#4787CE" },
  { nome: "Azul-claro", valor: "#8CC8E8" },
  { nome: "Verde", valor: "#4E9B70" },
  { nome: "Verde sálvia", valor: "#9BAC87" },
  { nome: "Amarelo", valor: "#E6C34F" },
  { nome: "Laranja", valor: "#ED873C" },
  { nome: "Cinza", valor: "#898991" },
  { nome: "Dourado", valor: "#C8A044" },
  { nome: "Terracota", valor: "#BD735D" },
  { nome: "Marrom", valor: "#805946" },
] as const;

const namedColorValues: Record<string, string> = Object.fromEntries(
  productColorPalette.map(({ nome, valor }) => [nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), valor]),
);

function singleColorValue(name: string) {
  const normalized = name.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/^#?[0-9a-f]{6}$/i.test(normalized)) return normalized.startsWith("#") ? normalized : `#${normalized}`;
  if (normalized.includes("branco quente")) return "#FFF0C7";
  if (normalized.includes("grafite")) return "#4E5058";
  if (normalized.includes("prata")) return "#B7BBC4";
  for (const [key, value] of Object.entries(namedColorValues)) if (normalized.includes(key)) return value;
  return "#B99AE8";
}

export function productColorPreview(name: string) {
  const parts = name.split(/\s+e\s+/i).map((part) => part.trim()).filter(Boolean);
  if (parts.length > 1) {
    const colors = parts.map(singleColorValue);
    return `linear-gradient(135deg, ${colors.map((color, index) => `${color} ${Math.round(index / colors.length * 100)}%, ${color} ${Math.round((index + 1) / colors.length * 100)}%`).join(", ")})`;
  }
  return singleColorValue(name);
}
