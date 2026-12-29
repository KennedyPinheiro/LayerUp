"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowBackIosNewRounded from "@mui/icons-material/ArrowBackIosNewRounded";
import ArrowForwardIosRounded from "@mui/icons-material/ArrowForwardIosRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import CheckCircleOutlineRounded from "@mui/icons-material/CheckCircleOutlineRounded";
import FavoriteBorderRounded from "@mui/icons-material/FavoriteBorderRounded";
import FavoriteRounded from "@mui/icons-material/FavoriteRounded";
import RemoveRounded from "@mui/icons-material/RemoveRounded";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MarketplaceHeader from "./marketplace-header";
import ProductArt from "./product-art";
import ProductColorSwatch from "./product-color-swatch";
import ProductReviews from "./product-reviews";
import ProductSpecifications from "./product-specifications";
import MarketplaceFooter from "./marketplace-footer";
import { useCart } from "./cart-provider";
import ScrollReveal from "@/components/ui/scroll-reveal";
import type { Product } from "@/lib/products";
import AuthDialog from "./auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useToast } from "@/components/ui/toast-provider";
import { useProductFavorite } from "./use-product-favorite";
import { urlImagemProduto } from "@/lib/product-images";

const moeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
const PENDING_BUY_NOW_KEY = "layerup-comprar-agora-pendente";

type PendingBuyNow = { productId: number; quantity: number; color: string };

export default function ProductDetailView({ produto }: { produto: Product }) {
  const router = useRouter();
  const [quantidade, setQuantidade] = useState(1);
  const [authOpen, setAuthOpen] = useState(false);
  const [confirmAddOpen, setConfirmAddOpen] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);
  const [buyNowAfterLogin, setBuyNowAfterLogin] = useState(false);
  const buyNowHandled = useRef(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [corSelecionada, setCorSelecionada] = useState("");
  const { addItem } = useCart();
  const { showToast } = useToast();
  const { favorito, saving: savingFavorite, toggleFavorite } = useProductFavorite(produto.id);
  const precoAtual = produto.precoDesconto ?? produto.preco;
  const dadosVendedor = produto as Product & { quantidade?: number; cores?: string[] };
  const coresDisponiveis = dadosVendedor.cores ?? [];
  const estoque = dadosVendedor.quantidade;

  const adicionarProduto = useCallback((qtd = quantidade, cor = corSelecionada) => {
    addItem(produto.id, qtd, cor || undefined);
    showToast("success", `${qtd} ${qtd === 1 ? "unidade adicionada" : "unidades adicionadas"} ao carrinho.`);
  }, [addItem, corSelecionada, produto.id, quantidade, showToast]);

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
        setConfirmAddOpen(true);
        return;
      }
    } catch {
      setAuthOpen(true);
      return;
    } finally {
      setCheckingAuth(false);
    }

    setAuthOpen(true);
  };

  const comprarAgora = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Não foi possível conectar ao Supabase para iniciar a compra.");
      return;
    }
    setCheckingAuth(true);
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        sessionStorage.setItem(PENDING_BUY_NOW_KEY, JSON.stringify({ productId: produto.id, quantity: quantidade, color: corSelecionada } satisfies PendingBuyNow));
        setBuyNowAfterLogin(true);
        setAuthOpen(true);
        return;
      }
      adicionarProduto();
      router.push("/carrinho");
    } catch {
      showToast("error", "Não foi possível verificar sua sessão. Entre e tente novamente.");
    } finally {
      setCheckingAuth(false);
    }
  };

  const handleAfterLogin = () => {
    setAuthOpen(false);
    if (buyNowAfterLogin) {
      setBuyNowAfterLogin(false);
      adicionarProduto();
      router.push("/carrinho");
    } else {
      setConfirmAddOpen(true);
    }
  };

  useEffect(() => {
    let pending: PendingBuyNow | null = null;
    try {
      const stored = sessionStorage.getItem(PENDING_BUY_NOW_KEY);
      if (stored) pending = JSON.parse(stored) as PendingBuyNow;
    } catch {
      sessionStorage.removeItem(PENDING_BUY_NOW_KEY);
    }
    if (!pending || pending.productId !== produto.id) return;
    if (buyNowHandled.current) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      if (buyNowHandled.current) return;
      buyNowHandled.current = true;
      addItem(pending!.productId, pending!.quantity, pending!.color || undefined);
      sessionStorage.removeItem(PENDING_BUY_NOW_KEY);
      showToast("success", "Produto adicionado. Continue a compra no carrinho.");
      router.push("/carrinho");
    });
  }, [addItem, produto.id, router, showToast]);

  useEffect(() => {
    setCorSelecionada(coresDisponiveis[0] ?? "");
    setImageIndex(0);
  }, [produto.id]);

  const imageIndices = produto.imagens?.length ? produto.imagens.map((_, index) => index) : [0, 1, 2];
  const previousImage = () => setImageIndex((current) => (current + imageIndices.length - 1) % imageIndices.length);
  const nextImage = () => setImageIndex((current) => (current + 1) % imageIndices.length);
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
                {produto.imagens?.[imageIndex]
                  ? <Box component="img" src={urlImagemProduto(produto.imagens[imageIndex])} alt={`${produto.nome} — imagem ${imageIndex + 1}`} sx={{ display: "block", width: "100%", height: { xs: 285, sm: 430, lg: 520 }, objectFit: "contain", borderRadius: { xs: 2.5, sm: 4 }, bgcolor: "action.hover" }} />
                  : <ProductArt kind={produto.kind} variant="detail" imageIndex={imageIndex} />}
              </Box>
              {produto.tag && <Chip label={produto.tag} color="primary" sx={{ position: "absolute", top: { xs: 12, sm: 18 }, left: { xs: 12, sm: 18 }, fontWeight: 750 }} />}
              <IconButton aria-label="Imagem anterior" onClick={previousImage} sx={{ position: "absolute", left: { xs: 8, sm: 16 }, top: "50%", transform: "translateY(-50%)", bgcolor: "background.paper", boxShadow: "0 5px 18px rgba(38,25,58,.1)", "&:hover": { bgcolor: "background.paper", color: "primary.main" } }}>
                <ArrowBackIosNewRounded fontSize="small" />
              </IconButton>
              <IconButton aria-label="Próxima imagem" onClick={nextImage} sx={{ position: "absolute", right: { xs: 8, sm: 16 }, top: "50%", transform: "translateY(-50%)", bgcolor: "background.paper", boxShadow: "0 5px 18px rgba(38,25,58,.1)", "&:hover": { bgcolor: "background.paper", color: "primary.main" } }}>
                <ArrowForwardIosRounded fontSize="small" />
              </IconButton>
              <IconButton aria-label={favorito ? "Remover dos favoritos" : "Adicionar aos favoritos"} aria-pressed={favorito} disabled={savingFavorite} onClick={() => void toggleFavorite()} sx={{ position: "absolute", top: { xs: 10, sm: 16 }, right: { xs: 10, sm: 16 }, width: 44, height: 44, bgcolor: favorito ? "rgba(255,255,255,.96)" : "background.paper", color: favorito ? "error.main" : "text.primary", boxShadow: favorito ? "0 5px 18px rgba(220,38,76,.24)" : "0 5px 18px rgba(38,25,58,.1)", transition: "transform .18s, color .18s", "&:hover": { bgcolor: "background.paper", color: "error.main", transform: "scale(1.08)" } }}>
                {favorito ? <FavoriteRounded /> : <FavoriteBorderRounded />}
              </IconButton>
            </Box>
            <Stack direction="row" spacing={1} sx={{ p: { xs: 1, sm: 1.4 } }}>
              {imageIndices.map((item) => <Box key={item} component="button" type="button" aria-label={`Ver imagem ${item + 1}`} aria-pressed={imageIndex === item} onClick={() => setImageIndex(item)} sx={{ flex: 1, height: { xs: 58, sm: 76 }, p: 0, border: 0, borderRadius: 2.5, overflow: "hidden", bgcolor: "transparent", cursor: "pointer", opacity: imageIndex === item ? 1 : .62, outline: imageIndex === item ? "2px solid" : "1px solid", outlineColor: imageIndex === item ? "primary.main" : "divider", transition: "opacity .2s, outline-color .2s", "&:hover": { opacity: 1 } }}>{produto.imagens?.[item] ? <Box component="img" src={urlImagemProduto(produto.imagens[item])} alt={`Miniatura ${item + 1} de ${produto.nome}`} sx={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} /> : <ProductArt kind={produto.kind} variant="mini" imageIndex={item} />}</Box>)}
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
              <Typography variant="body2" sx={{ fontWeight: 750 }}>{produto.avaliacao.toFixed(1)}</Typography>
              <Typography component="a" href="#avaliacoes" variant="body2" color="text.secondary" sx={{ textDecorationColor: "divider" }}>({produto.quantidadeAvaliacoes} avaliações)</Typography>
            </Stack>
            <Typography color="text.secondary" sx={{ mt: 2.3, lineHeight: 1.75, maxWidth: 670 }}>{produto.descricao}</Typography>

            {coresDisponiveis.length > 0 && <Box sx={{ mt: 2.2 }}><Typography variant="body2" sx={{ mb: .9 , fontWeight: 750}}>Cor: <Box component="span" sx={{ color: "text.secondary", fontWeight: 500 }}>{corSelecionada || "selecione uma opção"}</Box></Typography><Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>{coresDisponiveis.map((cor) => <Stack key={cor} spacing={.35} sx={{ minWidth: 44, alignItems: "center" }}><ProductColorSwatch color={cor} selected={corSelecionada === cor} onClick={() => setCorSelecionada(cor)} size={40} /><Typography variant="caption" color="text.secondary" sx={{ maxWidth: 76, fontSize: ".68rem", lineHeight: 1.15, textAlign: "center", overflowWrap: "anywhere" }}>{cor}</Typography></Stack>)}</Stack></Box>}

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
                <Typography sx={{ fontWeight: 750 }}>{quantidade}</Typography>
                <IconButton size="small" aria-label="Aumentar quantidade" disabled={typeof estoque === "number" && quantidade >= estoque} onClick={() => setQuantidade((atual) => atual + 1)}><AddRounded fontSize="small" /></IconButton>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ flex: 1 }}>
                <Button fullWidth variant="contained" size="large" startIcon={checkingAuth ? <CircularProgress size={18} color="inherit" /> : <ArrowForwardIosRounded />} disabled={checkingAuth || (typeof estoque === "number" && estoque <= 0)} onClick={() => void comprarAgora()} sx={{ borderRadius: 2.5, minHeight: 48, flex: 1 }}>Comprar agora</Button>
                <Button fullWidth variant="outlined" size="large" startIcon={<ShoppingBagOutlined />} disabled={checkingAuth || (typeof estoque === "number" && estoque <= 0)} onClick={handleAddToCart} sx={{ borderRadius: 2.5, minHeight: 48, flex: 1 }}>
                  {checkingAuth ? "Verificando acesso..." : typeof estoque === "number" && estoque <= 0 ? "Sem estoque" : "Adicionar ao carrinho"}
                </Button>
              </Stack>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.3 }}>Retirada ou entrega combinada diretamente com o vendedor.</Typography>
          </Paper>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", xl: "minmax(0, .9fr) minmax(0, 1.1fr)" }, gap: { xs: 2, sm: 3 }, mt: { xs: 2, sm: 3 } }}>
          <ScrollReveal><ProductSpecifications produto={produto} /></ScrollReveal>
          <ScrollReveal><Box id="avaliacoes" sx={{ scrollMarginTop: 100 }}><ProductReviews produto={produto} /></Box></ScrollReveal>
        </Box>
      </Container>
      <AuthDialog open={authOpen} onClose={() => { setAuthOpen(false); setBuyNowAfterLogin(false); sessionStorage.removeItem(PENDING_BUY_NOW_KEY); }} onAuthenticated={handleAfterLogin} description="Entre ou crie sua conta para continuar a compra." />
      <Dialog open={confirmAddOpen} onClose={() => setConfirmAddOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Confirmar produto no carrinho</DialogTitle>
        <DialogContent>
          <Stack spacing={1.1} sx={{ pt: .5 }}>
            <Typography sx={{ fontWeight: 750 }}>{produto.nome}</Typography>
            {corSelecionada && <Typography variant="body2" color="text.secondary">Cor: {corSelecionada}</Typography>}
            <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">Quantidade</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>{quantidade}</Typography></Stack>
            <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">Preço unitário</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>{moeda(precoAtual)}</Typography></Stack>
            <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1, pt: 1, borderTop: 1, borderColor: "divider" }}><Typography sx={{ fontWeight: 750 }}>Subtotal</Typography><Typography sx={{ fontWeight: 800 }}>{moeda(precoAtual * quantidade)}</Typography></Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmAddOpen(false)} color="inherit">Continuar escolhendo</Button>
          <Button variant="contained" onClick={() => { adicionarProduto(); setConfirmAddOpen(false); }}>Adicionar ao carrinho</Button>
        </DialogActions>
      </Dialog>
      <MarketplaceFooter />
    </Box>
  );
}
