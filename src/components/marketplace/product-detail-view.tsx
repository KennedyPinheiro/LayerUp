"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowBackIosNewRounded from "@mui/icons-material/ArrowBackIosNewRounded";
import ArrowForwardIosRounded from "@mui/icons-material/ArrowForwardIosRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import CheckCircleOutlineRounded from "@mui/icons-material/CheckCircleOutlineRounded";
import FavoriteBorderRounded from "@mui/icons-material/FavoriteBorderRounded";
import RemoveRounded from "@mui/icons-material/RemoveRounded";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Rating from "@mui/material/Rating";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MarketplaceHeader from "./marketplace-header";
import ProductArt from "./product-art";
import ProductReviews from "./product-reviews";
import ProductSpecifications from "./product-specifications";
import MarketplaceFooter from "./marketplace-footer";
import { useCart } from "./cart-provider";
import ScrollReveal from "@/components/ui/scroll-reveal";
import type { Product } from "@/lib/products";
import AuthDialog from "./auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";

const moeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
const PENDING_CART_ADD_KEY = "layerup-pending-cart-add";
const FAVORITES_KEY = "layerup-favoritos";

export default function ProductDetailView({ produto }: { produto: Product }) {
  const [quantidade, setQuantidade] = useState(1);
  const [adicionado, setAdicionado] = useState(false);
  const [quantidadeAdicionada, setQuantidadeAdicionada] = useState(1);
  const [favorito, setFavorito] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [corSelecionada, setCorSelecionada] = useState("");
  const pendingAddProcessing = useRef(false);
  const { addItem } = useCart();
  const precoAtual = produto.precoDesconto ?? produto.preco;
  const dadosVendedor = produto as Product & { quantidade?: number; cores?: string[] };
  const coresDisponiveis = dadosVendedor.cores ?? [];
  const estoque = dadosVendedor.quantidade;

  const adicionarProduto = useCallback((qtd = quantidade, cor = corSelecionada) => {
    addItem(produto.id, qtd, cor || undefined);
    setQuantidadeAdicionada(qtd);
    setAdicionado(true);
  }, [addItem, corSelecionada, produto.id, quantidade]);

  const handleAddToCart = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAuthOpen(true);
      return;
    }

    setCheckingAuth(true);
    try {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        adicionarProduto();
        return;
      }
    } catch {
      setAuthOpen(true);
      return;
    } finally {
      setCheckingAuth(false);
    }

    sessionStorage.setItem(PENDING_CART_ADD_KEY, JSON.stringify({ productId: produto.id, quantity, color: corSelecionada }));
    setAuthOpen(true);
  };

  const addAfterLogin = () => {
    sessionStorage.removeItem(PENDING_CART_ADD_KEY);
    adicionarProduto();
  };

  useEffect(() => {
    let active = true;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
      setFavorito(Array.isArray(saved) && saved.includes(produto.id));
    } catch {
      localStorage.removeItem(FAVORITES_KEY);
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      void supabase.auth.getUser().then(async ({ data }) => {
        if (!data.user) return;
        const { data: favorite } = await supabase.from("favoritos").select("produto_id").eq("comprador_id", data.user.id).eq("produto_id", produto.id).maybeSingle();
        if (active) setFavorito(Boolean(favorite));
      }).catch(() => undefined);
    }
    return () => { active = false; };
  }, [produto.id]);

  useEffect(() => {
    setCorSelecionada(coresDisponiveis[0] ?? "");
  }, [produto.id]);

  useEffect(() => {
    const saved = sessionStorage.getItem(PENDING_CART_ADD_KEY);
    if (!saved || pendingAddProcessing.current) return;

    let pending: { productId?: number; quantity?: number; color?: string };
    try {
      pending = JSON.parse(saved);
    } catch {
      sessionStorage.removeItem(PENDING_CART_ADD_KEY);
      return;
    }
    if (pending.productId !== produto.id) return;

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    pendingAddProcessing.current = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        pendingAddProcessing.current = false;
        return;
      }
      sessionStorage.removeItem(PENDING_CART_ADD_KEY);
      adicionarProduto(Math.max(1, Number(pending.quantity) || 1), pending.color);
    }).catch(() => { pendingAddProcessing.current = false; });
  }, [produto.id, adicionarProduto]);

  const imageIndices = [0, 1, 2];
  const previousImage = () => setImageIndex((current) => (current + imageIndices.length - 1) % imageIndices.length);
  const nextImage = () => setImageIndex((current) => (current + 1) % imageIndices.length);
  const toggleFavorite = async () => {
    const nextFavorite = !favorito;
    const supabase = getSupabaseBrowserClient();
    const { data } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
    if (supabase && data.user) {
      const result = nextFavorite
        ? await supabase.from("favoritos").insert({ comprador_id: data.user.id, produto_id: produto.id })
        : await supabase.from("favoritos").delete().eq("comprador_id", data.user.id).eq("produto_id", produto.id);
      if (result.error) return;
    }
    setFavorito(nextFavorite);
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
      const ids = Array.isArray(stored) ? stored.filter((id): id is number => Number.isInteger(id)) : [];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(nextFavorite ? [...new Set([...ids, produto.id])] : ids.filter((id) => id !== produto.id)));
    } catch {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(nextFavorite ? [produto.id] : []));
    }
  };

  return (
    <Box className="layerup-enter" sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
      <MarketplaceHeader busca="" onBuscaChange={() => undefined} />
      <Container maxWidth={false} sx={{ flex: 1, width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, pt: { xs: 2, sm: 3, lg: 4 }, pb: { xs: 4, sm: 5 } }}>
        <Button component={Link} href="/" startIcon={<ArrowBackRounded />} color="inherit" sx={{ mb: { xs: 2, sm: 3 }, px: 0, minHeight: 36 }}>
          Voltar para a loja
        </Button>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.05fr) minmax(380px, .95fr)" }, gap: { xs: 2, sm: 3, xl: 4 }, alignItems: "start" }}>
          <Paper className="layerup-enter" variant="outlined" sx={{ p: { xs: 1, sm: 1.3 }, borderRadius: { xs: 4, sm: 5 }, overflow: "hidden" }}>
            <Box sx={{ position: "relative" }}>
              <Box key={imageIndex} className="layerup-gallery-swap">
                <ProductArt kind={produto.kind} variant="detail" imageIndex={imageIndex} />
              </Box>
              {produto.tag && <Chip label={produto.tag} color="primary" sx={{ position: "absolute", top: { xs: 12, sm: 18 }, left: { xs: 12, sm: 18 }, fontWeight: 750 }} />}
              <IconButton aria-label="Imagem anterior" onClick={previousImage} sx={{ position: "absolute", left: { xs: 8, sm: 16 }, top: "50%", transform: "translateY(-50%)", bgcolor: "background.paper", boxShadow: "0 5px 18px rgba(38,25,58,.1)", "&:hover": { bgcolor: "background.paper", color: "primary.main" } }}>
                <ArrowBackIosNewRounded fontSize="small" />
              </IconButton>
              <IconButton aria-label="Próxima imagem" onClick={nextImage} sx={{ position: "absolute", right: { xs: 8, sm: 16 }, top: "50%", transform: "translateY(-50%)", bgcolor: "background.paper", boxShadow: "0 5px 18px rgba(38,25,58,.1)", "&:hover": { bgcolor: "background.paper", color: "primary.main" } }}>
                <ArrowForwardIosRounded fontSize="small" />
              </IconButton>
              <IconButton aria-label={favorito ? "Remover dos favoritos" : "Adicionar aos favoritos"} onClick={toggleFavorite} sx={{ position: "absolute", top: { xs: 10, sm: 16 }, right: { xs: 10, sm: 16 }, bgcolor: "background.paper", color: favorito ? "error.main" : "text.primary", boxShadow: "0 5px 18px rgba(38,25,58,.1)", "&:hover": { bgcolor: "background.paper", color: "error.main" } }}>
                <FavoriteBorderRounded />
              </IconButton>
            </Box>
            <Stack direction="row" spacing={1} sx={{ p: { xs: 1, sm: 1.4 } }}>
              {imageIndices.map((item) => <Box key={item} component="button" type="button" aria-label={`Ver imagem ${item + 1}`} aria-pressed={imageIndex === item} onClick={() => setImageIndex(item)} sx={{ flex: 1, height: { xs: 58, sm: 76 }, p: 0, border: 0, borderRadius: 2.5, overflow: "hidden", bgcolor: "transparent", cursor: "pointer", opacity: imageIndex === item ? 1 : .62, outline: imageIndex === item ? "2px solid" : "1px solid", outlineColor: imageIndex === item ? "primary.main" : "divider", transition: "opacity .2s, outline-color .2s", "&:hover": { opacity: 1 } }}><ProductArt kind={produto.kind} variant="mini" imageIndex={item} /></Box>)}
            </Stack>
          </Paper>

          <Paper className="layerup-enter" variant="outlined" sx={{ p: { xs: 2.2, sm: 3, md: 4 }, borderRadius: { xs: 4, sm: 5 } }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1 }}>
              <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>{produto.categoria}</Typography>
              {produto.precoDesconto && <Chip label="Oferta" size="small" color="secondary" sx={{ color: "primary.main", fontWeight: 750 }} />}
            </Stack>
            <Typography variant="h1" sx={{ fontSize: { xs: "2rem", sm: "2.6rem", xl: "3.15rem" }, lineHeight: 1.08, fontWeight: 820, letterSpacing: "-.055em", mt: 1 }}>{produto.nome}</Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 1.8 }}>
              <Rating value={produto.avaliacao} precision={0.1} readOnly size="small" />
              <Typography variant="body2" fontWeight={750}>{produto.avaliacao.toFixed(1)}</Typography>
              <Typography component="a" href="#avaliacoes" variant="body2" color="text.secondary" sx={{ textDecorationColor: "divider" }}>({produto.quantidadeAvaliacoes} avaliações)</Typography>
            </Stack>
            <Typography color="text.secondary" sx={{ mt: 2.3, lineHeight: 1.75, maxWidth: 670 }}>{produto.descricao}</Typography>

            {coresDisponiveis.length > 0 && <Box sx={{ mt: 2.2 }}><Typography variant="body2" fontWeight={750} sx={{ mb: .8 }}>Cor: <Box component="span" sx={{ color: "text.secondary", fontWeight: 500 }}>{corSelecionada || "selecione uma opção"}</Box></Typography><Stack direction="row" spacing={.8} useFlexGap sx={{ flexWrap: "wrap" }}>{coresDisponiveis.map((cor) => <Chip key={cor} label={cor} clickable color={corSelecionada === cor ? "primary" : "default"} variant={corSelecionada === cor ? "filled" : "outlined"} onClick={() => setCorSelecionada(cor)} />)}</Stack></Box>}

            <Stack direction="row" spacing={1.2} useFlexGap sx={{ alignItems: "baseline", flexWrap: "wrap", mt: 3 }}>
              <Typography variant="h3" sx={{ fontSize: { xs: "2rem", sm: "2.4rem" }, fontWeight: 820, letterSpacing: "-.05em" }}>{moeda(precoAtual)}</Typography>
              {produto.precoDesconto && <Typography variant="h6" color="text.secondary" sx={{ textDecoration: "line-through", fontWeight: 500 }}>{moeda(produto.preco)}</Typography>}
              {produto.precoDesconto && <Chip size="small" label={`Economize ${moeda(produto.preco - produto.precoDesconto)}`} sx={{ bgcolor: "secondary.main", color: "primary.main", fontWeight: 750 }} />}
            </Stack>
            <Stack direction="row" spacing={.8} sx={{ alignItems: "center", mt: 1 }}>
              <CheckCircleOutlineRounded sx={{ fontSize: 18, color: "success.main" }} />
              <Typography variant="body2" color="text.secondary">{typeof estoque === "number" ? `${estoque} ${estoque === 1 ? "unidade disponível" : "unidades disponíveis"} · ` : ""}Preço fixo · pagamento presencial na retirada ou entrega</Typography>
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2} sx={{ mt: 3.2 }}>
              <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", height: 48, px: .5, border: 1, borderColor: "divider", borderRadius: 3, width: { xs: "100%", sm: 136 } }}>
                <IconButton size="small" aria-label="Diminuir quantidade" disabled={quantidade <= 1} onClick={() => setQuantidade((atual) => Math.max(1, atual - 1))}><RemoveRounded fontSize="small" /></IconButton>
                <Typography fontWeight={750}>{quantidade}</Typography>
                <IconButton size="small" aria-label="Aumentar quantidade" disabled={typeof estoque === "number" && quantidade >= estoque} onClick={() => setQuantidade((atual) => atual + 1)}><AddRounded fontSize="small" /></IconButton>
              </Stack>
              <Button fullWidth variant="contained" size="large" startIcon={checkingAuth ? <CircularProgress size={18} color="inherit" /> : <ShoppingBagOutlined />} disabled={checkingAuth || (typeof estoque === "number" && estoque <= 0)} onClick={handleAddToCart} sx={{ borderRadius: 3, minHeight: 48 }}>
                {checkingAuth ? "Verificando acesso..." : typeof estoque === "number" && estoque <= 0 ? "Sem estoque" : "Adicionar ao carrinho"}
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.3 }}>Retirada ou entrega combinada diretamente com o vendedor.</Typography>
          </Paper>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", xl: "minmax(0, .9fr) minmax(0, 1.1fr)" }, gap: { xs: 2, sm: 3 }, mt: { xs: 2, sm: 3 } }}>
          <ScrollReveal><ProductSpecifications produto={produto} /></ScrollReveal>
          <ScrollReveal><Box id="avaliacoes" sx={{ scrollMarginTop: 100 }}><ProductReviews produto={produto} /></Box></ScrollReveal>
        </Box>
      </Container>
      <Snackbar open={adicionado} autoHideDuration={2500} onClose={() => setAdicionado(false)} message={`${quantidadeAdicionada} ${quantidadeAdicionada === 1 ? "unidade adicionada" : "unidades adicionadas"} ao carrinho`} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={addAfterLogin} description="Entre ou crie sua conta para adicionar este produto ao carrinho." />
      <MarketplaceFooter />
    </Box>
  );
}
