"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import ReviewsOutlined from "@mui/icons-material/ReviewsOutlined";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import WhatsApp from "@mui/icons-material/WhatsApp";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AuthDialog from "./auth-dialog";
import MarketplaceFooter from "./marketplace-footer";
import MarketplaceHeader from "./marketplace-header";
import ProductArt from "./product-art";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { Product } from "@/lib/products";
import { mapearProdutoBanco, produtoParaBanco, type ProdutoBanco } from "@/lib/catalog";
import { useToast } from "@/components/ui/toast-provider";

type ManagedProduct = Product & { quantidade: number; cores: string[]; visivel: boolean };
type ReviewRecord = { productId: number; rating: number; comment: string; date?: string };
type CustomRequest = { id: string; nome: string; descricao: string; dimensoes: string; data: string; status: string };
type StoreOrder = { id: string; codigo: string; status: string; forma_pagamento: string; forma_entrega: string; valor_total: number; criado_em: string; itens_pedido: { nome_produto: string; cor: string; quantidade: number; preco_unitario: number }[] };
type SellerUser = { id: string; email?: string; app_metadata?: Record<string, unknown> };
type Panel = "resumo" | "produtos" | "pedidos" | "avaliacoes" | "encomendas";

const PRODUCTS_KEY = "layerup-vendedor-produtos";
const REVIEWS_KEY = "layerup-avaliacoes";
const REQUESTS_KEY = "layerup-encomendas-personalizadas";
const paymentLabels: Record<string, string> = { a_combinar: "A combinar presencialmente", presencial: "Presencial", pix: "Pix", dinheiro: "Dinheiro", cartao_debito: "Cartão de débito", cartao_credito: "Cartão de crédito" };
export default function SellerDashboard() {
  const [panel, setPanel] = useState<Panel>("resumo");
  const [user, setUser] = useState<SellerUser | null>(null);
  const [authOpen, setAuthOpen] = useState(true);
  const [sellerAllowed, setSellerAllowed] = useState(false);
  const [databaseConnected, setDatabaseConnected] = useState(false);
  const [managedProducts, setManagedProducts] = useState<ManagedProduct[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("Decoração");
  const [preco, setPreco] = useState("");
  const [precoDesconto, setPrecoDesconto] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [cores, setCores] = useState("Lilás, Preto, Branco");
  const [kind, setKind] = useState<Product["kind"]>("vaso");
  const { showToast } = useToast();

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const applyUser = (current: SellerUser | null) => {
      setUser(current);
      const role = current?.app_metadata?.tipo_perfil;
      setSellerAllowed(role === "vendedor" || role === "admin");
      if (current) setAuthOpen(false);
    };
    void supabase.auth.getUser().then(({ data }) => applyUser(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => applyUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!sellerAllowed || !user?.id) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;
    const carregarPainel = async () => {
      const { data: productRows, error: productError } = await supabase.from("produtos").select("*").order("criado_em", { ascending: false });
      if (!active) return;
      if (productError) {
        showToast("error", `Não foi possível carregar o catálogo do Supabase: ${productError.message}`);
        return;
      }
      let rows = (productRows ?? []) as ProdutoBanco[];
      const mappedProducts = rows.map(mapearProdutoBanco);
      setManagedProducts(mappedProducts);
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(mappedProducts));

      const [{ data: reviewRows }, { data: requestRows }, { data: orderRows, error: orderError }] = await Promise.all([
        supabase.from("avaliacoes").select("produto_id,nota,comentario,criado_em").order("criado_em", { ascending: false }),
        supabase.from("encomendas_personalizadas").select("id,codigo,nome_peca,descricao,medidas_cm,status,criado_em").order("criado_em", { ascending: false }),
        supabase.from("pedidos").select("id,codigo,status,forma_pagamento,forma_entrega,valor_total,criado_em,itens_pedido(nome_produto,cor,quantidade,preco_unitario)").order("criado_em", { ascending: false }),
      ]);
      if (!active) return;
      if (orderError) showToast("error", `Não foi possível carregar os pedidos da loja: ${orderError.message}`);
      setOrders((orderRows ?? []) as StoreOrder[]);
      setReviews((reviewRows ?? []).map((review: { produto_id: number; nota: number; comentario: string; criado_em: string }) => ({ productId: Number(review.produto_id), rating: Number(review.nota), comment: review.comentario, date: new Date(review.criado_em).toLocaleDateString("pt-BR") })));
      setRequests((requestRows ?? []).map((request: { id: string; codigo: string; nome_peca: string; descricao: string; medidas_cm: string; status: string; criado_em: string }) => ({ id: request.id, nome: request.nome_peca, descricao: request.descricao, dimensoes: request.medidas_cm, data: new Date(request.criado_em).toLocaleDateString("pt-BR"), status: request.status })));
      setDatabaseConnected(true);
    };
    void carregarPainel();
    return () => { active = false; };
  }, [sellerAllowed, user?.id, showToast]);

  useEffect(() => {
    try {
      const savedProducts: unknown = JSON.parse(localStorage.getItem(PRODUCTS_KEY) ?? "null");
      setManagedProducts(Array.isArray(savedProducts) ? savedProducts : []);
      const savedReviews: unknown = JSON.parse(localStorage.getItem(REVIEWS_KEY) ?? "[]");
      setReviews(Array.isArray(savedReviews) ? savedReviews.filter((review) => review && typeof review.productId === "number" && typeof review.rating === "number") : []);
      const savedRequests: unknown = JSON.parse(localStorage.getItem(REQUESTS_KEY) ?? "[]");
      setRequests(Array.isArray(savedRequests) ? savedRequests : []);
    } catch {
      setManagedProducts([]);
    }
  }, []);

  const visibleCount = managedProducts.filter((product) => product.visivel).length;
  const lowStockCount = managedProducts.filter((product) => product.quantidade <= 3).length;
  const productNames = useMemo(() => new Map(managedProducts.map((product) => [product.id, product.nome])), [managedProducts]);

  const openNewProduct = () => {
    setEditId(null);
    setNome(""); setCategoria("Decoração"); setPreco(""); setPrecoDesconto(""); setQuantidade("1"); setCores("Lilás, Preto, Branco"); setKind("vaso"); setFormOpen(true);
  };

  const openEditProduct = (product: ManagedProduct) => {
    setEditId(product.id); setNome(product.nome); setCategoria(product.categoria); setPreco(String(product.preco)); setPrecoDesconto(product.precoDesconto ? String(product.precoDesconto) : ""); setQuantidade(String(product.quantidade)); setCores(product.cores.join(", ")); setKind(product.kind); setFormOpen(true);
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedPrice = Number(preco.replace(",", "."));
    const parsedDiscount = precoDesconto.trim() ? Number(precoDesconto.replace(",", ".")) : undefined;
    const parsedQuantity = Math.max(0, Number.parseInt(quantidade, 10) || 0);
    if (!nome.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0 || (parsedDiscount !== undefined && (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0 || parsedDiscount >= parsedPrice))) return;
    const availableColors = cores.split(",").map((color) => color.trim()).filter(Boolean);
    const existing = editId === null ? undefined : managedProducts.find((product) => product.id === editId);
    const base: Product = existing ?? {
      id: Date.now(), nome: nome.trim(), categoria, preco: parsedPrice, kind,
      descricao: "Produto impresso em 3D. Consulte o vendedor para mais detalhes.", material: "PLA", dimensoes: "A consultar", acabamento: "A consultar", avaliacao: 0, quantidadeAvaliacoes: 0, avaliacoes: [],
    };
    const updated: ManagedProduct = { ...base, nome: nome.trim(), categoria, preco: parsedPrice, precoDesconto: parsedDiscount, kind, quantidade: parsedQuantity, cores: availableColors, visivel: existing?.visivel ?? true };
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user?.id || !sellerAllowed) {
      showToast("error", "Entre com a conta vendedora para salvar no Supabase.");
      return;
    }
    const result = existing
      ? await supabase.from("produtos").update(produtoParaBanco(updated)).eq("id", editId).select("*").single()
      : await supabase.from("produtos").insert({ ...produtoParaBanco(updated), vendedor_id: user.id }).select("*").single();
    if (result.error) {
      showToast("error", `Não foi possível salvar no Supabase: ${result.error.message}`);
      return;
    }
    const savedProduct = mapearProdutoBanco(result.data as ProdutoBanco);
    const next = existing ? managedProducts.map((product) => product.id === editId ? savedProduct : product) : [savedProduct, ...managedProducts];
    setManagedProducts(next);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(next));
    setFormOpen(false);
    setPanel("produtos");
    showToast("success", existing ? "Produto atualizado no Supabase." : "Produto cadastrado no Supabase.");
  };

  const toggleVisibility = async (id: number) => {
    const product = managedProducts.find((item) => item.id === id);
    if (!product || !user?.id) return;
    const visivel = !product.visivel;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Não foi possível conectar ao Supabase.");
      return;
    }
    const { error } = await supabase.from("produtos").update({ visivel }).eq("id", id);
    if (error) {
      showToast("error", `Não foi possível alterar a visibilidade: ${error.message}`);
      return;
    }
    const next = managedProducts.map((item) => item.id === id ? { ...item, visivel } : item);
    setManagedProducts(next);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(next));
    showToast("success", visivel ? "Produto publicado na loja." : "Produto ocultado da loja.");
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
      <MarketplaceHeader busca="" onBuscaChange={() => undefined} />
      <Container maxWidth={false} sx={{ flex: 1, width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, py: { xs: 2.5, sm: 4 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, gap: 2, mb: 3 }}>
          <Box><Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>ÁREA DO VENDEDOR</Typography><Typography variant="h1" sx={{ fontSize: { xs: "1.9rem", sm: "2.6rem" }, fontWeight: 850, letterSpacing: "-.055em" }}>Painel da loja</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Gerencie catálogo, estoque, avaliações e encomendas.</Typography></Box>
          {sellerAllowed && <Button variant="contained" startIcon={<AddRounded />} onClick={openNewProduct} sx={{ borderRadius: 2.5, minHeight: 44 }}>Cadastrar produto</Button>}
        </Stack>

        {!user ? <Paper variant="outlined" sx={{ p: 4, textAlign: "center", borderRadius: 4 }}><Typography variant="h6" fontWeight={800}>Entre com uma conta autorizada</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>O painel é liberado pelo Admin LayerUp.</Typography><Button onClick={() => setAuthOpen(true)} variant="contained" sx={{ mt: 2 }}>Entrar</Button></Paper> : !sellerAllowed ? <Alert severity="warning" sx={{ borderRadius: 3 }}>Esta conta ainda não tem acesso ao painel. Peça ao Admin LayerUp para autorizar o e-mail cadastrado.</Alert> : <>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mb: 2.5, overflowX: { xs: "auto", sm: "visible" }, pb: { xs: .5, sm: 0 } }}>
            {[{ id: "resumo" as const, label: "Visão geral", icon: <StorefrontOutlined /> }, { id: "produtos" as const, label: "Produtos", icon: <Inventory2Outlined /> }, { id: "pedidos" as const, label: "Pedidos", icon: <ShoppingBagOutlined /> }, { id: "avaliacoes" as const, label: "Avaliações", icon: <ReviewsOutlined /> }, { id: "encomendas" as const, label: "Encomendas", icon: <WhatsApp /> }].map((item) => <Button key={item.id} onClick={() => setPanel(item.id)} startIcon={item.icon} color={panel === item.id ? "primary" : "inherit"} variant={panel === item.id ? "contained" : "outlined"} sx={{ flexShrink: 0, borderRadius: 2.5 }}>{item.label}</Button>)}
          </Stack>
          <Alert severity={databaseConnected ? "success" : "info"} sx={{ mb: 2.5, borderRadius: 3 }}>{databaseConnected ? "Catálogo, pedidos, avaliações e encomendas carregados do Supabase." : "Conectando catálogo e solicitações ao Supabase…"}</Alert>

          {panel === "resumo" && <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4, minmax(0, 1fr))" }, gap: { xs: 1.2, sm: 2 } }}>
            {[{ label: "Produtos cadastrados", value: managedProducts.length, detail: `${visibleCount} visíveis`, icon: <Inventory2Outlined /> }, { label: "Estoque baixo", value: lowStockCount, detail: "3 unidades ou menos", icon: <StorefrontOutlined /> }, { label: "Pedidos", value: orders.length, detail: "compras registradas", icon: <ShoppingBagOutlined /> }, { label: "Encomendas", value: requests.length, detail: "solicitações personalizadas", icon: <WhatsApp /> }].map((metric) => <Paper key={metric.label} variant="outlined" sx={{ p: { xs: 1.7, sm: 2.4 }, borderRadius: 3.5 }}><Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">{metric.label}</Typography><Box sx={{ color: "primary.main" }}>{metric.icon}</Box></Stack><Typography variant="h4" sx={{ mt: 1.5, fontWeight: 850 }}>{metric.value}</Typography><Typography variant="caption" color="text.secondary">{metric.detail}</Typography></Paper>)}
            <Paper variant="outlined" sx={{ gridColumn: "1 / -1", p: { xs: 2, sm: 3 }, borderRadius: 3.5 }}><Typography variant="h6" fontWeight={800}>Atalhos da loja</Typography><Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1.5 }}><Button onClick={openNewProduct} startIcon={<AddRounded />} variant="contained">Novo produto</Button><Button onClick={() => setPanel("encomendas")} startIcon={<WhatsApp />} variant="outlined">Ver encomendas personalizadas</Button></Stack></Paper>
          </Box>}

          {panel === "produtos" && <Stack spacing={1.3}>
            {!managedProducts.length && <Alert severity="info" sx={{ borderRadius: 3 }}>Seu catálogo está vazio. Cadastre um produto para começar a vender.</Alert>}
            {managedProducts.map((product) => <Paper key={product.id} variant="outlined" sx={{ p: { xs: 1.3, sm: 2 }, borderRadius: 3.5, display: "grid", gridTemplateColumns: { xs: "76px minmax(0,1fr)", sm: "100px minmax(0,1fr) auto" }, gap: { xs: 1.2, sm: 2 }, alignItems: "center", opacity: product.visivel ? 1 : .68 }}>
              <ProductArt kind={product.kind} variant="mini" />
              <Box sx={{ minWidth: 0 }}><Stack direction="row" spacing={.8} sx={{ alignItems: "center", flexWrap: "wrap" }}><Typography variant="subtitle2" fontWeight={800}>{product.nome}</Typography><Chip size="small" label={product.visivel ? "Visível" : "Oculto"} color={product.visivel ? "success" : "default"} /></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: .4 }}>R$ {(product.precoDesconto ?? product.preco).toFixed(2).replace(".", ",")}{product.precoDesconto ? <Box component="span" sx={{ ml: .8, textDecoration: "line-through", opacity: .72 }}>R$ {product.preco.toFixed(2).replace(".", ",")}</Box> : null} · estoque {product.quantidade}</Typography><Stack direction="row" spacing={.5} sx={{ mt: .8, flexWrap: "wrap" }}>{product.cores.map((color) => <Chip key={color} size="small" variant="outlined" label={color} />)}</Stack></Box>
              <Stack direction={{ xs: "row", sm: "column" }} sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, justifyContent: "flex-end", gap: .6 }}><Button size="small" onClick={() => openEditProduct(product)}>Editar</Button><Button size="small" color={product.visivel ? "inherit" : "primary"} startIcon={product.visivel ? <VisibilityOffOutlined /> : <VisibilityOutlined />} onClick={() => toggleVisibility(product.id)}>{product.visivel ? "Ocultar" : "Exibir"}</Button></Stack>
            </Paper>)}
          </Stack>}

          {panel === "pedidos" && <Stack spacing={1.3}>
            <Box><Typography variant="h6" fontWeight={800}>Pedidos da loja</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .4 }}>A forma de pagamento foi informada pelo comprador; o pagamento continua presencial.</Typography></Box>
            {orders.length ? orders.map((order) => <Paper key={order.id} variant="outlined" sx={{ p: { xs: 1.6, sm: 2.2 }, borderRadius: 3.5 }}>
              <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, gap: 1 }}>
                <Box><Typography variant="subtitle1" fontWeight={800}>{order.codigo}</Typography><Typography variant="caption" color="text.secondary">{new Date(order.criado_em).toLocaleString("pt-BR")}</Typography></Box>
                <Stack direction="row" spacing={.8} useFlexGap sx={{ flexWrap: "wrap" }}><Chip size="small" color="primary" label={order.status.replaceAll("_", " ")} /><Chip size="small" variant="outlined" label={paymentLabels[order.forma_pagamento] ?? "Pagamento presencial"} /></Stack>
              </Stack>
              <Stack spacing={.7} sx={{ mt: 1.5 }}>
                {(order.itens_pedido ?? []).map((item, index) => <Stack key={`${order.id}-${index}`} direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary">{item.quantidade} × {item.nome_produto}{item.cor ? ` · ${item.cor}` : ""}</Typography><Typography variant="body2" fontWeight={650}>R$ {(Number(item.preco_unitario) * Number(item.quantidade)).toFixed(2).replace(".", ",")}</Typography></Stack>)}
              </Stack>
              <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1, borderTop: 1, borderColor: "divider", mt: 1.3, pt: 1.2 }}><Typography variant="body2" color="text.secondary">Total do pedido</Typography><Typography variant="subtitle1" fontWeight={800}>R$ {Number(order.valor_total).toFixed(2).replace(".", ",")}</Typography></Stack>
            </Paper>) : <Alert severity="info" sx={{ borderRadius: 3 }}>Os pedidos dos compradores aparecerão aqui.</Alert>}
          </Stack>}

          {panel === "avaliacoes" && <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3.5 }}><Typography variant="h6" fontWeight={800}>Avaliações dos produtos</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .4, mb: 2 }}>Comentários enviados pelos compradores.</Typography>{reviews.length ? <Stack divider={<Divider flexItem />}>{reviews.map((review, index) => <Box key={`${review.productId}-${index}`} sx={{ py: 1.8 }}><Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="subtitle2" fontWeight={800}>{productNames.get(review.productId) ?? "Produto removido"}</Typography><Rating value={review.rating} readOnly size="small" /></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: .7 }}>{review.comment}</Typography><Typography variant="caption" color="text.secondary">{review.date ?? "Avaliação recebida"}</Typography></Box>)}</Stack> : <Alert severity="info">As avaliações recebidas aparecerão aqui.</Alert>}</Paper>}

          {panel === "encomendas" && <Stack spacing={2}><Alert severity="info" icon={<WhatsApp />} sx={{ borderRadius: 3 }}><strong>Notificações via WhatsApp</strong><br />O envio automático por Baileys precisa de um serviço Node.js sempre ativo, pareado com o WhatsApp do vendedor. A interface está preparada, mas a conexão ainda precisa ser configurada.</Alert><Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3.5 }}><Typography variant="h6" fontWeight={800}>Solicitações personalizadas</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .4, mb: 2 }}>Acompanhe as ideias enviadas pelos compradores e responda com orçamento.</Typography>{requests.length ? <Stack spacing={1.2}>{requests.map((request) => <Paper key={request.id} variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}><Stack direction="row" sx={{ justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}><Typography fontWeight={800}>{request.nome}</Typography><Chip size="small" color="primary" label={request.status?.replaceAll("_", " ") ?? "aguardando orçamento"} /></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: .7 }}>{request.descricao}</Typography><Typography variant="caption" color="text.secondary">Medidas: {request.dimensoes || "não informadas"} · {request.data}</Typography></Paper>)}</Stack> : <Alert severity="info">Quando um comprador solicitar uma peça personalizada, ela aparecerá aqui.</Alert>}</Paper></Stack>}
        </>}
      </Container>
      <MarketplaceFooter />
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} description="Entre com a conta principal para acessar o painel do vendedor." />
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} fullWidth maxWidth="sm"><Box component="form" onSubmit={saveProduct}><DialogTitle sx={{ fontWeight: 820 }}>{editId === null ? "Cadastrar produto" : "Editar produto"}</DialogTitle><DialogContent><Stack spacing={1.8} sx={{ pt: .5 }}><TextField label="Nome do produto" required value={nome} onChange={(event) => setNome(event.target.value)} fullWidth /><Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}><TextField select label="Categoria" value={categoria} onChange={(event) => setCategoria(event.target.value)} fullWidth>{["Decoração", "Casa e iluminação", "Organização", "Acessórios"].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</TextField><TextField select label="Tipo de peça" value={kind} onChange={(event) => setKind(event.target.value as Product["kind"])} fullWidth>{[{ id: "vaso", name: "Vaso" }, { id: "luminaria", name: "Luminária" }, { id: "organizador", name: "Organizador" }, { id: "suporte", name: "Suporte" }].map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}</TextField></Stack><Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}><TextField label="Preço (R$)" type="number" slotProps={{ htmlInput: { min: .01, step: .01 } }} required value={preco} onChange={(event) => setPreco(event.target.value)} fullWidth /><TextField label="Preço promocional (opcional)" type="number" slotProps={{ htmlInput: { min: .01, step: .01 } }} value={precoDesconto} onChange={(event) => setPrecoDesconto(event.target.value)} fullWidth /></Stack><TextField label="Quantidade em estoque" type="number" slotProps={{ htmlInput: { min: 0, step: 1 } }} required value={quantidade} onChange={(event) => setQuantidade(event.target.value)} fullWidth /><TextField label="Cores disponíveis" helperText="Separe as cores por vírgula." value={cores} onChange={(event) => setCores(event.target.value)} fullWidth /></Stack></DialogContent><DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={() => setFormOpen(false)} color="inherit">Cancelar</Button><Button type="submit" variant="contained">Salvar produto</Button></DialogActions></Box></Dialog>
    </Box>
  );
}
