"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import MarketplaceHeader from "./marketplace-header";
import MarketplaceFooter from "./marketplace-footer";
import CartItemCard from "./cart-item-card";
import { useCart } from "./cart-provider";
import { produtos } from "@/lib/products";
import ScrollReveal from "@/components/ui/scroll-reveal";
import AuthDialog from "./auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { mapearProdutoBanco, type ProdutoBanco } from "@/lib/catalog";

const moeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

export default function CartView() {
  const { items, itemCount, setQuantity, removeItem, clearCart } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [formaEntrega, setFormaEntrega] = useState("combinar");
  const [aviso, setAviso] = useState(false);
  const [busca, setBusca] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [pedidoErro, setPedidoErro] = useState("");
  const [catalogo, setCatalogo] = useState(produtos);

  useEffect(() => {
    let active = true;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("layerup-vendedor-produtos") ?? "null");
      if (Array.isArray(saved)) setCatalogo(saved.filter((product) => product && product.visivel !== false && typeof product.id === "number"));
    } catch {
      localStorage.removeItem("layerup-vendedor-produtos");
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      void supabase.from("produtos").select("*").eq("visivel", true).then(({ data, error }) => {
        if (active && !error && data?.length) setCatalogo(data.map((row: ProdutoBanco) => mapearProdutoBanco(row)));
      });
    }
    return () => { active = false; };
  }, []);

  const linhas = useMemo(() => items.flatMap((item) => {
    const produto = catalogo.find((candidate) => candidate.id === item.productId);
    return produto ? [{ ...item, produto }] : [];
  }), [items, catalogo]);
  const subtotal = linhas.reduce((total, item) => total + (item.produto.precoDesconto ?? item.produto.preco) * item.quantity, 0);
  const economia = linhas.reduce((total, item) => total + ((item.produto.preco - (item.produto.precoDesconto ?? item.produto.preco)) * item.quantity), 0);

  const revisarPedido = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setPedidoErro("Não foi possível conectar ao Supabase.");
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setCheckoutOpen(false);
      setAuthOpen(true);
      return;
    }
    const { error } = await supabase.rpc("criar_pedido", {
      p_forma_entrega: formaEntrega,
      p_itens: linhas.map((item) => ({ productId: item.productId, quantity: item.quantity, color: item.color ?? "" })),
    });
    if (error) {
      setPedidoErro(`Não foi possível registrar o pedido: ${error.message}`);
      return;
    }
    clearCart();
    setCheckoutOpen(false);
    setAviso(true);
  };

  return (
    <Box className="layerup-enter" sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
      <MarketplaceHeader busca={busca} onBuscaChange={setBusca} />
      <Container maxWidth={false} sx={{ flex: 1, width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, pt: { xs: 2.5, sm: 4 }, pb: { xs: 4, sm: 5 } }}>
        <Button component={Link} href="/#catalogo" startIcon={<ArrowBackRounded />} color="inherit" sx={{ mb: 2, px: 0, minHeight: 36 }}>Continuar comprando</Button>
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "flex-end" }, gap: 1.5, mb: 3 }}>
          <Box>
            <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>Sua seleção</Typography>
            <Typography variant="h1" sx={{ fontSize: { xs: "2rem", sm: "2.65rem" }, fontWeight: 820, letterSpacing: "-.055em", lineHeight: 1.1 }}>Carrinho</Typography>
          </Box>
          {itemCount > 0 && <Chip icon={<ShoppingBagOutlined />} label={`${itemCount} ${itemCount === 1 ? "item" : "itens"}`} variant="outlined" sx={{ borderColor: "divider", fontWeight: 700 }} />}
        </Stack>

        {linhas.length === 0 ? (
          <Paper variant="outlined" sx={{ py: { xs: 6, sm: 9 }, px: 2, borderRadius: 4, textAlign: "center", borderStyle: "dashed" }}>
            <Box sx={{ width: 58, height: 58, display: "grid", placeItems: "center", mx: "auto", borderRadius: 3, bgcolor: "secondary.main", color: "primary.main" }}><ShoppingBagOutlined sx={{ fontSize: 28 }} /></Box>
            <Typography variant="h5" sx={{ mt: 2, fontWeight: 800 }}>Seu carrinho está vazio</Typography>
            <Typography color="text.secondary" sx={{ mt: .7 }}>Explore a loja e encontre uma peça para levar com você.</Typography>
            <Button component={Link} href="/#catalogo" variant="contained" endIcon={<ArrowForwardRounded />} sx={{ mt: 2.5, borderRadius: 3 }}>Ver produtos</Button>
          </Paper>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 360px" }, alignItems: "start", gap: { xs: 2, sm: 3 } }}>
            <ScrollReveal>
              <Stack spacing={1.5} className="layerup-stagger">
                {linhas.map((item) => <CartItemCard key={`${item.productId}-${item.color ?? ""}`} produto={item.produto} quantidade={item.quantity} cor={item.color} onQuantidadeChange={(quantity) => setQuantity(item.productId, quantity, item.color)} onRemover={() => removeItem(item.productId, item.color)} />)}
              </Stack>
            </ScrollReveal>

            <ScrollReveal>
              <Paper variant="outlined" sx={{ p: { xs: 2.2, sm: 2.6 }, borderRadius: 4, position: { lg: "sticky" }, top: { lg: 150 } }}>
                <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: "-.03em" }}>Resumo do pedido</Typography>
                <Stack spacing={1.5} sx={{ mt: 2.2 }}>
                  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">Produtos ({itemCount})</Typography><Typography variant="body2" fontWeight={650}>{moeda(subtotal + economia)}</Typography></Stack>
                  {economia > 0 && <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="success.main">Descontos</Typography><Typography variant="body2" color="success.main" fontWeight={700}>−{moeda(economia)}</Typography></Stack>}
                  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">Retirada ou entrega</Typography><Typography variant="body2" color="text.secondary">A combinar</Typography></Stack>
                </Stack>
                <Box sx={{ borderTop: 1, borderColor: "divider", my: 2.2 }} />
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", gap: 1 }}><Typography variant="subtitle1" fontWeight={750}>Total</Typography><Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.04em" }}>{moeda(subtotal)}</Typography></Stack>
                <Button fullWidth variant="contained" size="large" endIcon={<ArrowForwardRounded />} onClick={() => setCheckoutOpen(true)} sx={{ mt: 2.3, borderRadius: 3, minHeight: 48 }}>Continuar com o pedido</Button>
                <Stack direction="row" spacing={1} sx={{ mt: 1.6, alignItems: "flex-start", p: 1.4, borderRadius: 2.5, bgcolor: "action.hover" }}>
                  <LocalShippingOutlined sx={{ fontSize: 18, color: "primary.main", mt: .1 }} />
                  <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5 }}>Pagamento presencial no momento da retirada ou entrega combinada com o vendedor.</Typography>
                </Stack>
              </Paper>
            </ScrollReveal>
          </Box>
        )}
      </Container>
      <MarketplaceFooter />

      <Dialog open={checkoutOpen} onClose={() => setCheckoutOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Como prefere receber?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>O vendedor confirma a disponibilidade e combina o pagamento presencial com você.</Typography>
          <TextField select fullWidth label="Retirada ou entrega" value={formaEntrega} onChange={(event) => setFormaEntrega(event.target.value)}>
            <MenuItem value="combinar">Quero combinar com o vendedor</MenuItem>
            <MenuItem value="retirada">Retirada presencial</MenuItem>
            <MenuItem value="entrega">Entrega a combinar</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setCheckoutOpen(false)} color="inherit">Voltar ao carrinho</Button>
          <Button variant="contained" onClick={revisarPedido}>Revisar pedido</Button>
        </DialogActions>
      </Dialog>
      <Snackbar open={aviso} autoHideDuration={3500} onClose={() => setAviso(false)} message="Pedido registrado. O vendedor combinará os próximos passos com você." anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
      <Snackbar open={Boolean(pedidoErro)} autoHideDuration={5000} onClose={() => setPedidoErro("")} message={pedidoErro} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={() => { setAuthOpen(false); void revisarPedido(); }} description="Entre ou crie sua conta para registrar e acompanhar este pedido." />
    </Box>
  );
}
