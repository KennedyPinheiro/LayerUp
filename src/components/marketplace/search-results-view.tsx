"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import SearchRounded from "@mui/icons-material/SearchRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import MarketplaceFooter from "./marketplace-footer";
import MarketplaceHeader from "./marketplace-header";
import ProductCard from "./product-card";
import { produtos, type Product } from "@/lib/products";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { mapearProdutoBanco, type ProdutoBanco } from "@/lib/catalog";

type SortMode = "relevancia" | "menor-preco" | "maior-preco" | "nome";
const normalizar = (value: string) => value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export default function SearchResultsView({ initialQuery, mode = "all", embedded = false, onCustomRequest }: { initialQuery: string; mode?: "all" | "offers" | "custom"; embedded?: boolean; onCustomRequest?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [catalogo, setCatalogo] = useState<Product[]>(produtos);
  const [categoria, setCategoria] = useState("Todas");
  const [precoMin, setPrecoMin] = useState("");
  const [precoMax, setPrecoMax] = useState("");
  const [ordenacao, setOrdenacao] = useState<SortMode>("relevancia");
  const [showOfferRain, setShowOfferRain] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    if (supabase) void supabase.rpc("layerup_listar_produtos_visiveis", { p_produto_id: null }).then(({ data }) => {
      if (active && data) setCatalogo((data as ProdutoBanco[]).map(mapearProdutoBanco));
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (mode !== "offers") {
      setShowOfferRain(false);
      return;
    }
    const playedKey = "layerup-ofertas-presentes-exibidos-v1";
    try {
      if (window.localStorage.getItem(playedKey)) return;
      window.localStorage.setItem(playedKey, "1");
    } catch {
      return;
    }
    setShowOfferRain(true);
    const timer = window.setTimeout(() => setShowOfferRain(false), 8600);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const categorias = useMemo(() => ["Todas", ...Array.from(new Set(catalogo.map((product) => product.categoria))).sort((a, b) => a.localeCompare(b, "pt-BR"))], [catalogo]);
  const resultados = useMemo(() => {
    const terms = normalizar(query).split(/\s+/).filter(Boolean);
    const min = precoMin ? Number(precoMin) : 0;
    const max = precoMax ? Number(precoMax) : Number.POSITIVE_INFINITY;
    const filtered = catalogo.filter((product) => {
      const haystack = normalizar(`${product.nome} ${product.categoria} ${product.descricao} ${product.tag ?? ""}`);
      const price = product.precoDesconto ?? product.preco;
      const isCustom = product.categoria.toLocaleLowerCase("pt-BR").includes("personaliz") || /personaliz/i.test(product.tag ?? "") || product.kind === "luminaria_personalizada";
      const modeMatch = mode === "all" || (mode === "offers" ? Boolean(product.precoDesconto && product.precoDesconto < product.preco) : isCustom);
      return modeMatch && terms.every((term) => haystack.includes(term)) && (categoria === "Todas" || product.categoria === categoria) && price >= min && price <= max;
    });
    const relevance = (product: Product) => {
      const name = normalizar(product.nome);
      const category = normalizar(product.categoria);
      const q = normalizar(query);
      return (name === q ? 100 : name.startsWith(q) ? 50 : name.includes(q) ? 25 : 0) + (category.includes(q) ? 10 : 0);
    };
    return filtered.sort((a, b) => {
      if (ordenacao === "menor-preco") return (a.precoDesconto ?? a.preco) - (b.precoDesconto ?? b.preco);
      if (ordenacao === "maior-preco") return (b.precoDesconto ?? b.preco) - (a.precoDesconto ?? a.preco);
      if (ordenacao === "nome") return a.nome.localeCompare(b.nome, "pt-BR");
      return relevance(b) - relevance(a) || a.nome.localeCompare(b.nome, "pt-BR");
    });
  }, [catalogo, categoria, precoMax, precoMin, query, ordenacao]);

  const limparFiltros = () => {
    setCategoria("Todas");
    setPrecoMin("");
    setPrecoMax("");
    setOrdenacao("relevancia");
  };

  return <Box sx={{ minHeight: embedded ? undefined : "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
    {!embedded && <MarketplaceHeader busca={query} onBuscaChange={setQuery} catalogo={catalogo} />}
    {mode === "offers" && showOfferRain && <Box aria-hidden="true" sx={{ position: "fixed", zIndex: 5, pointerEvents: "none", overflow: "hidden", inset: { xs: "100px 0 0", sm: "124px 0 0" }, opacity: .33 }}>
      {[{ left: "6%", delay: "0s", size: 24 }, { left: "16%", delay: ".45s", size: 19 }, { left: "29%", delay: ".9s", size: 26 }, { left: "43%", delay: "1.35s", size: 18 }, { left: "57%", delay: "1.8s", size: 23 }, { left: "69%", delay: "2.25s", size: 20 }, { left: "82%", delay: "2.7s", size: 27 }, { left: "93%", delay: "3.15s", size: 18 }].map((gift, index) => <Box key={index} component="span" className="layerup-gift-rain" sx={{ position: "absolute", left: gift.left, top: 0, fontSize: gift.size, opacity: .72, animationDelay: gift.delay, animationDuration: "5.2s", filter: "drop-shadow(0 2px 4px rgba(64,38,90,.14))" }}>🎁</Box>)}
    </Box>}
    <Container maxWidth={false} sx={{ flex: 1, width: "100%", px: embedded ? 0 : { xs: 1.2, sm: 3, md: 4, lg: 5, xl: 7 }, pt: embedded ? 0 : { xs: 2, sm: 4 }, pb: embedded ? 2 : { xs: 4, sm: 7 } }}>
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { xs: "flex-start", sm: "flex-end" }, justifyContent: "space-between", gap: 1.5, mb: 3, position: "relative", zIndex: 6 }}>
        <Box>
          <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>{mode === "offers" ? "Descontos ativos no catálogo" : mode === "custom" ? "Produtos personalizáveis" : "Busca na LayerUp"}</Typography>
          <Typography component="h1" variant="h4" sx={{ fontSize: { xs: "1.65rem", sm: "2.2rem" }, fontWeight: 820, letterSpacing: "-.04em", overflowWrap: "anywhere" }}>{query.trim() ? `Resultados para “${query.trim()}”` : mode === "offers" ? "Ofertas da loja" : mode === "custom" ? "Personalizados" : "Todos os produtos"}</Typography>
        </Box>
        <Stack spacing={.55} sx={{ alignItems: { xs: "flex-start", sm: "flex-end" }, width: { xs: "100%", sm: "auto" }, position: "relative", zIndex: 6 }}>{mode === "custom" && onCustomRequest && <Button variant="contained" onClick={onCustomRequest} sx={{ flexShrink: 0 }}>Solicitar pedido</Button>}<Typography variant="body2" color="text.secondary">{resultados.length} {resultados.length === 1 ? "produto encontrado" : "produtos encontrados"}</Typography></Stack>
      </Stack>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "240px minmax(0, 1fr)" }, alignItems: "start", gap: { xs: 2, md: 3 } }}>
        <Paper component="aside" variant="outlined" sx={{ p: { xs: 1.7, sm: 2 }, borderRadius: "18px" }}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: .8 }}>Categoria</Typography>
              <FormControl fullWidth size="small">
                <InputLabel id="search-category-label">Categoria</InputLabel>
                <Select labelId="search-category-label" value={categoria} label="Categoria" onChange={(event) => setCategoria(event.target.value)}>
                  {categorias.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
                </Select>
              </FormControl>
            </Box>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: .8 }}>Faixa de preço</Typography>
              <Stack direction="row" spacing={1}>
                <TextField label="Mínimo" type="number" size="small" value={precoMin} onChange={(event) => setPrecoMin(event.target.value)} slotProps={{ htmlInput: { min: 0, step: "0.01" } }} />
                <TextField label="Máximo" type="number" size="small" value={precoMax} onChange={(event) => setPrecoMax(event.target.value)} slotProps={{ htmlInput: { min: 0, step: "0.01" } }} />
              </Stack>
            </Box>
            <Button onClick={limparFiltros} startIcon={<RestartAltRounded />} color="inherit" sx={{ justifyContent: "flex-start", px: 0 }}>Limpar filtros</Button>
          </Stack>
        </Paper>

        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" sx={{ justifyContent: "flex-end", mb: 1.5 }}>
            <FormControl size="small" sx={{ minWidth: 190 }}>
              <InputLabel id="search-sort-label">Ordenar por</InputLabel>
              <Select labelId="search-sort-label" value={ordenacao} label="Ordenar por" onChange={(event) => setOrdenacao(event.target.value as SortMode)}>
                <MenuItem value="relevancia">Mais relevantes</MenuItem>
                <MenuItem value="menor-preco">Menor preço</MenuItem>
                <MenuItem value="maior-preco">Maior preço</MenuItem>
                <MenuItem value="nome">Nome</MenuItem>
              </Select>
            </FormControl>
          </Stack>
          {resultados.length ? <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))", xl: "repeat(5, minmax(0, 1fr))" }, gap: { xs: .75, sm: 1.7, md: 2 } }}>
            {resultados.map((product) => <ProductCard key={product.id} produto={product} onAdicionar={(item) => router.push(`/produto/${item.id}`)} />)}
          </Box> : <Paper variant="outlined" sx={{ p: { xs: 3, sm: 5 }, borderRadius: "18px", textAlign: "center" }}>
            <SearchRounded sx={{ color: "text.disabled", fontSize: 38 }} />
            <Typography variant="h6" sx={{ fontWeight: 800, mt: 1 }}>Não encontramos produtos com esses filtros</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Tente buscar por outro termo ou limpe os filtros.</Typography>
            <Button onClick={limparFiltros} sx={{ mt: 1.5 }}>Limpar filtros</Button>
          </Paper>}
        </Box>
      </Box>
    </Container>
    {!embedded && <MarketplaceFooter />}
  </Box>;
}
