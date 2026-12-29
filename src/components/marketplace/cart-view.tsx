"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import MarketplaceHeader from "./marketplace-header";
import MarketplaceFooter from "./marketplace-footer";
import CartItemCard from "./cart-item-card";
import { useCart, type CartEntry } from "./cart-provider";
import { produtos } from "@/lib/products";
import ScrollReveal from "@/components/ui/scroll-reveal";
import AuthDialog from "./auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { mapearProdutoBanco, type ProdutoBanco } from "@/lib/catalog";
import { useToast } from "@/components/ui/toast-provider";

const moeda = (valor: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
const chaveItem = (item: Pick<CartEntry, "productId" | "color">) => `${item.productId}::${item.color ?? ""}`;
const PENDING_CHECKOUT_KEY = "layerup-checkout-pendente";

type PendingCheckout = { selectedKeys: string[]; formaEntrega: string; formaPagamento: string };

export default function CartView() {
  const { items, itemCount, setQuantity, removeItem } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [itemsToRemove, setItemsToRemove] = useState<CartEntry[]>([]);
  const [formaEntrega, setFormaEntrega] = useState("combinar");
  const [formaPagamento, setFormaPagamento] = useState("a_combinar");
  const [busca, setBusca] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [catalogo, setCatalogo] = useState(produtos);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const { showToast } = useToast();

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
      void supabase.rpc("layerup_listar_produtos_visiveis", { p_produto_id: null }).then(({ data, error }) => {
        if (!active) return;
        if (error) {
          showToast("error", `Não foi possível carregar os produtos do carrinho: ${error.message}`);
          return;
        }
        setCatalogo(((data ?? []) as ProdutoBanco[]).map(mapearProdutoBanco));
      });
    }
    return () => { active = false; };
  }, [showToast]);

  const linhas = useMemo(() => items.flatMap((item) => {
    const produto = catalogo.find((candidate) => candidate.id === item.productId);
    return produto ? [{ ...item, produto, key: chaveItem(item), preco: produto.precoDesconto ?? produto.preco }] : [];
  }), [items, catalogo]);
  const keysSignature = linhas.map((item) => item.key).join("|");
  useEffect(() => {
    setSelectedKeys(new Set(linhas.map((item) => item.key)));
    // Reset selection only when cart rows are added or removed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keysSignature]);

  useEffect(() => {
    let pending: PendingCheckout | null = null;
    try {
      const stored = sessionStorage.getItem(PENDING_CHECKOUT_KEY);
      if (stored) pending = JSON.parse(stored) as PendingCheckout;
    } catch {
      sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
    }
    if (!pending || !Array.isArray(pending.selectedKeys)) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        setAuthOpen(true);
        return;
      }
      setSelectedKeys(new Set(pending?.selectedKeys));
      setFormaEntrega(pending?.formaEntrega ?? "combinar");
      setFormaPagamento(pending?.formaPagamento ?? "a_combinar");
      setCheckoutOpen(true);
      sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
    });
  }, []);

  const selectedLines = linhas.filter((item) => selectedKeys.has(item.key));
  const subtotal = selectedLines.reduce((total, item) => total + item.preco * item.quantity, 0);
  const itemSavings = selectedLines.reduce((total, item) => total + ((item.produto.preco - item.preco) * item.quantity), 0);
  const allSelected = linhas.length > 0 && selectedLines.length === linhas.length;
  const someSelected = selectedLines.length > 0 && selectedLines.length < linhas.length;

  const askToRemove = (entries: CartEntry[]) => {
    if (!entries.length) return;
    setItemsToRemove(entries);
    setRemoveDialogOpen(true);
  };

  const confirmRemoval = () => {
    for (const item of itemsToRemove) removeItem(item.productId, item.color);
    setSelectedKeys((current) => {
      const next = new Set(current);
      itemsToRemove.forEach((item) => next.delete(chaveItem(item)));
      return next;
    });
    showToast("success", itemsToRemove.length === 1 ? "Produto removido do carrinho." : `${itemsToRemove.length} itens removidos do carrinho.`);
    setItemsToRemove([]);
    setRemoveDialogOpen(false);
  };

  const alterarQuantidade = (item: CartEntry, quantidade: number) => {
    if (quantidade <= 0) {
      askToRemove([item]);
      return;
    }
    setQuantity(item.productId, quantidade, item.color);
  };

  const revisarPedido = async () => {
    if (!selectedLines.length) {
      showToast("error", "Selecione pelo menos um produto para continuar.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Não foi possível conectar ao Supabase.");
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      try {
        sessionStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify({ selectedKeys: [...selectedKeys], formaEntrega, formaPagamento } satisfies PendingCheckout));
      } catch {
        showToast("error", "Não foi possível preservar os dados da compra. Tente novamente.");
        return;
      }
      setCheckoutOpen(false);
      setAuthOpen(true);
      return;
    }
    const { error } = await supabase.rpc("criar_pedido", {
      p_forma_entrega: formaEntrega,
      p_itens: selectedLines.map((item) => ({ productId: item.productId, quantity: item.quantity, color: item.color ?? "" })),
      p_forma_pagamento: formaPagamento,
    });
    if (error) {
      showToast("error", `Não foi possível registrar o pedido: ${error.message}`);
      return;
    }
    selectedLines.forEach((item) => removeItem(item.productId, item.color));
    sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
    setSelectedKeys(new Set());
    setCheckoutOpen(false);
    showToast("success", "Pedido registrado. A forma de pagamento escolhida foi informada à equipe da loja.");
  };

  const retomarCheckout = () => {
    setAuthOpen(false);
    try {
      const stored = sessionStorage.getItem(PENDING_CHECKOUT_KEY);
      if (stored) {
        const pending = JSON.parse(stored) as PendingCheckout;
        setSelectedKeys(new Set(pending.selectedKeys));
        setFormaEntrega(pending.formaEntrega);
        setFormaPagamento(pending.formaPagamento);
      }
      sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
    } catch {
      sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
    }
    setCheckoutOpen(true);
  };

  return (
    <Box className="layerup-enter" sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
      <MarketplaceHeader busca={busca} onBuscaChange={setBusca} catalogo={catalogo} />
      <Container maxWidth={false} sx={{ flex: 1, width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, pt: { xs: 2.5, sm: 4 }, pb: { xs: 4, sm: 5 } }}>
        <Button component={Link} href="/#catalogo" startIcon={<ArrowBackRounded />} color="inherit" sx={{ mb: 2, px: 0, minHeight: 36 }}>Continuar comprando</Button>
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "flex-end" }, gap: 1.5, mb: 3 }}>
          <Box><Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>Sua seleção</Typography><Typography variant="h1" sx={{ fontSize: { xs: "2rem", sm: "2.65rem" }, fontWeight: 820, letterSpacing: "-.055em", lineHeight: 1.1 }}>Carrinho</Typography></Box>
          {itemCount > 0 && <Chip icon={<ShoppingBagOutlined />} label={`${itemCount} ${itemCount === 1 ? "item" : "itens"}`} variant="outlined" sx={{ borderColor: "divider", fontWeight: 700 }} />}
        </Stack>

        {linhas.length === 0 ? (
          <Paper variant="outlined" sx={{ py: { xs: 6, sm: 9 }, px: 2, borderRadius: { xs: 2.5, sm: 3 }, textAlign: "center", borderStyle: "dashed" }}>
            <Box sx={{ width: 58, height: 58, display: "grid", placeItems: "center", mx: "auto", borderRadius: 3, bgcolor: "secondary.main", color: "primary.main" }}><ShoppingBagOutlined sx={{ fontSize: 28 }} /></Box>
            <Typography variant="h5" sx={{ mt: 2, fontWeight: 800 }}>Seu carrinho está vazio</Typography><Typography color="text.secondary" sx={{ mt: .7 }}>Explore a loja e encontre uma peça para levar com você.</Typography>
            <Button component={Link} href="/#catalogo" variant="contained" endIcon={<ArrowForwardRounded />} sx={{ mt: 2.5, borderRadius: 3 }}>Ver produtos</Button>
          </Paper>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 360px" }, alignItems: "start", gap: { xs: 2, sm: 3 } }}>
            <ScrollReveal>
              <Stack spacing={1.5}>
                <Paper variant="outlined" sx={{ px: { xs: 1.2, sm: 2 }, py: 1, borderRadius: { xs: 2, sm: 2.5 }, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
                  <Stack direction="row" sx={{ alignItems: "center", minWidth: 0 }}>
                    <Checkbox checked={allSelected} indeterminate={someSelected} onChange={(event) => setSelectedKeys(event.target.checked ? new Set(linhas.map((item) => item.key)) : new Set())} slotProps={{ input: { "aria-label": "Selecionar todos os produtos" } }} />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{selectedLines.length} de {linhas.length} produtos selecionados</Typography>
                  </Stack>
                  <Button size="small" color="inherit" disabled={!selectedLines.length} onClick={() => askToRemove(selectedLines)} sx={{ borderRadius: 2.5, color: "text.secondary" }}>Remover selecionados</Button>
                </Paper>
                {linhas.map((item) => <CartItemCard key={item.key} produto={item.produto} quantidade={item.quantity} cor={item.color} selecionado={selectedKeys.has(item.key)} onSelecionar={(checked) => setSelectedKeys((current) => { const next = new Set(current); checked ? next.add(item.key) : next.delete(item.key); return next; })} onQuantidadeChange={(quantity) => alterarQuantidade(item, quantity)} onRemover={() => askToRemove([item])} />)}
              </Stack>
            </ScrollReveal>

            <ScrollReveal>
              <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.4 }, borderRadius: { xs: 2.5, sm: 3 }, position: { lg: "sticky" }, top: { lg: 150 } }}>
                <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: "-.03em" }}>Resumo da seleção</Typography>
                <Stack spacing={1.35} sx={{ mt: 2 }}>
                  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">Produtos selecionados</Typography><Typography variant="body2" sx={{ fontWeight: 650 }}>{selectedLines.reduce((sum, item) => sum + item.quantity, 0)}</Typography></Stack>
                  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">Subtotal</Typography><Typography variant="body2" sx={{ fontWeight: 650 }}>{moeda(subtotal + itemSavings)}</Typography></Stack>
                  {itemSavings > 0 && <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="success.main">Descontos</Typography><Typography variant="body2" color="success.main" sx={{ fontWeight: 700 }}>−{moeda(itemSavings)}</Typography></Stack>}
                  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">Retirada ou entrega</Typography><Typography variant="body2" color="text.secondary">A combinar</Typography></Stack>
                </Stack>
                <Box sx={{ borderTop: 1, borderColor: "divider", my: 2.2 }} />
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", gap: 1 }}><Typography variant="subtitle1" sx={{ fontWeight: 750 }}>Total</Typography><Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.04em" }}>{moeda(subtotal)}</Typography></Stack>
                <Button fullWidth variant="contained" size="large" endIcon={<ArrowForwardRounded />} disabled={!selectedLines.length} onClick={() => setCheckoutOpen(true)} sx={{ mt: 2.3, borderRadius: 3, minHeight: 48 }}>Revisar compra</Button>
                <Stack direction="row" spacing={1} sx={{ mt: 1.6, alignItems: "flex-start", p: 1.3, borderRadius: 2, bgcolor: "action.hover" }}><LocalShippingOutlined sx={{ fontSize: 18, color: "primary.main", mt: .1 }} /><Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5 }}>O pagamento é presencial na retirada ou entrega. Você pode informar ao vendedor como pretende pagar.</Typography></Stack>
              </Paper>
            </ScrollReveal>
          </Box>
        )}
      </Container>
      <MarketplaceFooter />

      <Dialog open={checkoutOpen} onClose={() => setCheckoutOpen(false)} fullWidth maxWidth="sm" scroll="paper" slotProps={{ paper: { sx: { mx: { xs: 1.5, sm: 2 }, width: { xs: "calc(100% - 24px)", sm: "100%" }, borderRadius: { xs: 2.5, sm: 2.75 }, overflow: "hidden" } } }}>
        <DialogTitle component="div" sx={{ px: { xs: 2.5, sm: 3.5 }, py: 2.2, borderBottom: 1, borderColor: "divider", bgcolor: "action.hover" }}>
          <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".1em" }}>REVISÃO DA COMPRA</Typography>
          <Typography variant="h5" sx={{ mt: .15, fontWeight: 820, letterSpacing: "-.035em" }}>Confirme seu pedido</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: .45 }}>Revise os itens, a entrega e a forma de pagamento.</Typography>
        </DialogTitle>
        <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pt: 2.2, pb: 2.5 }}>
          <Stack spacing={1} sx={{ mb: 2 }}>
            {selectedLines.map((item) => <Paper key={item.key} variant="outlined" sx={{ p: { xs: 1.25, sm: 1.5 }, borderRadius: 2 }}>
              <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1.5, alignItems: "flex-start" }}>
                <Box sx={{ minWidth: 0 }}><Typography variant="body2" sx={{ fontWeight: 750 }}>{item.produto.nome}</Typography>{item.color && <Typography variant="caption" color="text.secondary">Cor: {item.color} · </Typography>}<Typography variant="caption" color="text.secondary">{item.quantity} × {moeda(item.preco)}</Typography></Box>
                <Typography variant="body2" sx={{ flexShrink: 0 , fontWeight: 800}}>{moeda(item.preco * item.quantity)}</Typography>
              </Stack>
            </Paper>)}
          </Stack>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", borderTop: 1, borderColor: "divider", pt: 1.5, mb: 2 }}><Typography variant="subtitle1" sx={{ fontWeight: 750 }}>Total</Typography><Typography variant="h5" sx={{ fontWeight: 850 }}>{moeda(subtotal)}</Typography></Stack>
          <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2.25 }}>
          <Stack spacing={1.5}>
            <TextField select fullWidth label="Retirada ou entrega" value={formaEntrega} onChange={(event) => setFormaEntrega(event.target.value)}>
              <MenuItem value="combinar">Quero combinar com a loja</MenuItem><MenuItem value="retirada">Retirada presencial</MenuItem><MenuItem value="entrega">Entrega a combinar</MenuItem>
            </TextField>
            <TextField select fullWidth label="Como pretende pagar presencialmente?" value={formaPagamento} onChange={(event) => setFormaPagamento(event.target.value)}>
              <MenuItem value="a_combinar">Ainda vou combinar</MenuItem><MenuItem value="pix">Pix</MenuItem><MenuItem value="dinheiro">Dinheiro</MenuItem><MenuItem value="cartao_debito">Cartão de débito</MenuItem><MenuItem value="cartao_credito">Cartão de crédito</MenuItem>
            </TextField>
          </Stack>
          </Paper>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, py: 2, borderTop: 1, borderColor: "divider", gap: .8, flexWrap: "wrap" }}><Button onClick={() => setCheckoutOpen(false)} color="inherit">Voltar ao carrinho</Button><Button variant="contained" onClick={revisarPedido} sx={{ minHeight: 42, px: 2.2 }}>Confirmar pedido</Button></DialogActions>
      </Dialog>

      <Dialog open={removeDialogOpen} onClose={() => setRemoveDialogOpen(false)} fullWidth maxWidth="xs" slotProps={{ paper: { sx: { mx: 1.5, width: "calc(100% - 24px)", borderRadius: { xs: 2.5, sm: 2.75 }, overflow: "hidden" } } }}>
        <DialogTitle sx={{ px: 2.7, py: 2.2, fontWeight: 800 }}>{itemsToRemove.length > 1 ? "Remover produtos selecionados?" : "Remover produto do carrinho?"}</DialogTitle>
        <DialogContent sx={{ px: 2.7, pb: 2.5 }}><Typography variant="body2" color="text.secondary">{itemsToRemove.length > 1 ? `Você vai remover ${itemsToRemove.length} itens selecionados do carrinho.` : `A quantidade de ${linhas.find((item) => item.key === chaveItem(itemsToRemove[0] ?? { productId: -1 }))?.produto.nome ?? "este produto"} chegará a zero e será removida do carrinho.`}</Typography></DialogContent>
        <DialogActions sx={{ px: 2.7, py: 1.8, borderTop: 1, borderColor: "divider" }}><Button onClick={() => setRemoveDialogOpen(false)} color="inherit">Manter no carrinho</Button><Button variant="contained" color="error" onClick={confirmRemoval}>Remover</Button></DialogActions>
      </Dialog>

      <AuthDialog open={authOpen} onClose={() => { setAuthOpen(false); sessionStorage.removeItem(PENDING_CHECKOUT_KEY); }} onAuthenticated={retomarCheckout} description="Entre ou crie sua conta para continuar a compra. Seus itens e preferências serão mantidos." />
    </Box>
  );
}
