"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import PhotoCameraOutlined from "@mui/icons-material/PhotoCameraOutlined";
import ReviewsOutlined from "@mui/icons-material/ReviewsOutlined";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import SendRounded from "@mui/icons-material/SendRounded";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import WhatsApp from "@mui/icons-material/WhatsApp";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import Alert from "@mui/material/Alert";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Checkbox from "@mui/material/Checkbox";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AuthDialog from "./auth-dialog";
import MarketplaceFooter from "./marketplace-footer";
import MarketplaceHeader from "./marketplace-header";
import WhatsappConnectionCard from "./whatsapp-connection-card";
import ProductArt from "./product-art";
import ProductColorSwatch from "./product-color-swatch";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { Product } from "@/lib/products";
import { mapearProdutoBanco, produtoParaBanco, type ProdutoBanco } from "@/lib/catalog";
import { PRODUCT_IMAGES_BUCKET, urlImagemProduto } from "@/lib/product-images";
import { productColorPalette } from "@/lib/product-colors";
import { useToast } from "@/components/ui/toast-provider";

type ManagedProduct = Product & { quantidade: number; cores: string[]; visivel: boolean };
type ReviewRecord = { productId: number; rating: number; comment: string; date?: string; variante?: string | null };
type CustomRequest = { id: string; codigo: string; compradorId: string; nome: string; descricao: string; dimensoes: string; data: string; status: string };
type CustomMessage = { id: number; encomenda_id: string; remetente_id: string; mensagem: string; criado_em: string };
type StoreOrder = { id: string; codigo: string; status: string; forma_pagamento: string; forma_entrega: string; valor_total: number; criado_em: string; itens_pedido: { nome_produto: string; cor: string; quantidade: number; preco_unitario: number }[] };
type OrderMessage = { id: number; pedido_id: string; remetente_id: string; mensagem: string; criado_em: string };
type SellerUser = { id: string; email?: string; app_metadata?: Record<string, unknown> };
type ProductImageDraft = { id: string; path?: string; file?: File; preview: string };
type Panel = "resumo" | "produtos" | "pedidos" | "avaliacoes" | "encomendas";

const PRODUCTS_KEY = "layerup-vendedor-produtos";
const REVIEWS_KEY = "layerup-avaliacoes";
const REQUESTS_KEY = "layerup-encomendas-personalizadas";
const paymentLabels: Record<string, string> = { a_combinar: "A combinar presencialmente", presencial: "Presencial", pix: "Pix", dinheiro: "Dinheiro", cartao_debito: "Cartão de débito", cartao_credito: "Cartão de crédito" };
const orderStatusLabels: Record<string, string> = { aguardando_confirmacao: "Aguardando confirmação", aceito: "Aceito", em_producao: "Em produção", concluido: "Concluído", cancelado: "Cancelado" };
const productCategories = ["Acessórios", "Colecionáveis", "Personalizados", "Natal", "Halloween", "Dia dos Namorados", "Dia das Mães", "Dia dos Pais", "Páscoa", "Aniversário", "Formatura", "Presentes"];
const productFormColorOptions = productColorPalette.slice(0, 8);
const productKinds: Array<{ id: Product["kind"]; name: string }> = [
  { id: "chaveiro", name: "Chaveiro" },
  { id: "action_figure", name: "Action figure" },
  { id: "luminaria_personalizada", name: "Luminária personalizada" },
  { id: "suporte", name: "Suporte" },
  { id: "kit_natalino", name: "Kit natalino" },
];
export default function SellerDashboard() {
  const [panel, setPanel] = useState<Panel>("resumo");
  const [buscaProdutos, setBuscaProdutos] = useState("");
  const [user, setUser] = useState<SellerUser | null>(null);
  const [authOpen, setAuthOpen] = useState(true);
  const [sellerAllowed, setSellerAllowed] = useState(false);
  const [managedProducts, setManagedProducts] = useState<ManagedProduct[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [customMessages, setCustomMessages] = useState<Record<string, CustomMessage[]>>({});
  const [customFiles, setCustomFiles] = useState<Record<string, Array<{ name: string; url: string }>>>({});
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const [sendingCustomId, setSendingCustomId] = useState<string | null>(null);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [orderMessages, setOrderMessages] = useState<Record<string, OrderMessage[]>>({});
  const [messageDrafts, setMessageDrafts] = useState<Record<string, string>>({});
  const [sendingMessageId, setSendingMessageId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [productImages, setProductImages] = useState<ProductImageDraft[]>([]);
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("Acessórios");
  const [preco, setPreco] = useState("");
  const [precoDesconto, setPrecoDesconto] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [cores, setCores] = useState<string[]>([]);
  const [customColor, setCustomColor] = useState("#9b78d1");
  const [kind, setKind] = useState<Product["kind"]>("chaveiro");
  const [destaqueHome, setDestaqueHome] = useState(false);
  const [limiteDestaques, setLimiteDestaques] = useState("12");
  const [savingHomeSettings, setSavingHomeSettings] = useState(false);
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
      const rows = (productRows ?? []) as ProdutoBanco[];
      const mappedProducts = rows.map(mapearProdutoBanco);
      setManagedProducts(mappedProducts);
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(mappedProducts));
      const { data: storeSettings } = await supabase.from("configuracoes_loja").select("limite_destaques").eq("id", true).maybeSingle();
      if (!active) return;
      if (storeSettings?.limite_destaques) setLimiteDestaques(String(storeSettings.limite_destaques));

      const [{ data: reviewRows }, { data: requestRows }, { data: orderRows, error: orderError }] = await Promise.all([
        supabase.from("avaliacoes_publicas").select("produto_id,nota,comentario,variante,criado_em").order("criado_em", { ascending: false }),
        supabase.from("encomendas_personalizadas").select("id,codigo,comprador_id,nome_peca,descricao,medidas_cm,status,criado_em").order("criado_em", { ascending: false }),
        supabase.from("pedidos").select("id,codigo,status,forma_pagamento,forma_entrega,valor_total,criado_em,itens_pedido(nome_produto,cor,quantidade,preco_unitario)").order("criado_em", { ascending: false }),
      ]);
      if (!active) return;
      if (orderError) showToast("error", `Não foi possível carregar os pedidos da loja: ${orderError.message}`);
      setOrders((orderRows ?? []) as StoreOrder[]);
      const orderIds = (orderRows ?? []).map((order: { id: string }) => order.id);
      const { data: messageRows, error: messageError } = orderIds.length
        ? await supabase.from("mensagens_pedidos").select("id,pedido_id,remetente_id,mensagem,criado_em").in("pedido_id", orderIds).order("criado_em", { ascending: true })
        : { data: [], error: null };
      if (!active) return;
      if (messageError) showToast("error", `Não foi possível carregar as mensagens: ${messageError.message}`);
      setOrderMessages((messageRows ?? []).reduce((grouped: Record<string, OrderMessage[]>, message: OrderMessage) => {
        grouped[message.pedido_id] = [...(grouped[message.pedido_id] ?? []), message];
        return grouped;
      }, {}));
      setReviews((reviewRows ?? []).map((review: { produto_id: number; nota: number; comentario: string; variante?: string | null; criado_em: string }) => ({ productId: Number(review.produto_id), rating: Number(review.nota), comment: review.comentario, variante: review.variante ?? null, date: new Date(review.criado_em).toLocaleDateString("pt-BR") })));
      const customRequests = (requestRows ?? []) as Array<{ id: string; codigo: string; comprador_id: string; nome_peca: string; descricao: string; medidas_cm: string; status: string; criado_em: string }>;
      setRequests(customRequests.map((request) => ({ id: request.id, codigo: request.codigo, compradorId: request.comprador_id, nome: request.nome_peca, descricao: request.descricao, dimensoes: request.medidas_cm, data: new Date(request.criado_em).toLocaleDateString("pt-BR"), status: request.status })));
      const requestFiles = await Promise.all(customRequests.map(async (request) => {
        const folder = `${request.comprador_id}/${request.id}`;
        const { data: files } = await supabase.storage.from("arquivos-encomendas").list(folder);
        const links = await Promise.all((files ?? []).map(async (file) => {
          const { data: signed } = await supabase.storage.from("arquivos-encomendas").createSignedUrl(`${folder}/${file.name}`, 300);
          return signed?.signedUrl ? { name: file.name.replace(/^\d+-/, ""), url: signed.signedUrl } : null;
        }));
        return [request.id, links.filter((file): file is { name: string; url: string } => Boolean(file))] as const;
      }));
      if (!active) return;
      setCustomFiles(Object.fromEntries(requestFiles));
      const requestIds = (requestRows ?? []).map((request: { id: string }) => request.id);
      const { data: customMessageRows, error: customMessageError } = requestIds.length
        ? await supabase.from("mensagens_encomendas").select("id,encomenda_id,remetente_id,mensagem,criado_em").in("encomenda_id", requestIds).order("criado_em", { ascending: true })
        : { data: [], error: null };
      if (!active) return;
      if (customMessageError) showToast("error", `Não foi possível carregar as conversas: ${customMessageError.message}`);
      setCustomMessages((customMessageRows ?? []).reduce((grouped: Record<string, CustomMessage[]>, message: CustomMessage) => {
        grouped[message.encomenda_id] = [...(grouped[message.encomenda_id] ?? []), message];
        return grouped;
      }, {}));
    };
    void carregarPainel();
    return () => { active = false; };
  }, [sellerAllowed, user?.id, showToast]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const ids = requests.map((request) => request.id);
    if (!sellerAllowed || !supabase || ids.length === 0) return;
    const refreshCustomMessages = async () => {
      const { data } = await supabase.from("mensagens_encomendas").select("id,encomenda_id,remetente_id,mensagem,criado_em").in("encomenda_id", ids).order("criado_em", { ascending: true });
      setCustomMessages((data ?? []).reduce((grouped: Record<string, CustomMessage[]>, message: CustomMessage) => {
        grouped[message.encomenda_id] = [...(grouped[message.encomenda_id] ?? []), message];
        return grouped;
      }, {}));
    };
    const channel = supabase.channel("seller-custom-request-messages").on("postgres_changes", { event: "*", schema: "public", table: "mensagens_encomendas" }, () => void refreshCustomMessages()).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [requests, sellerAllowed]);

  const sendCustomMessage = async (requestId: string) => {
    const mensagem = (customDrafts[requestId] ?? "").trim();
    const supabase = getSupabaseBrowserClient();
    if (!mensagem || !supabase || !user?.id) return;
    setSendingCustomId(requestId);
    const { data, error } = await supabase.from("mensagens_encomendas").insert({ encomenda_id: requestId, remetente_id: user.id, mensagem }).select("id,encomenda_id,remetente_id,mensagem,criado_em").single();
    setSendingCustomId(null);
    if (error) { showToast("error", `Não foi possível enviar: ${error.message}`); return; }
    setCustomMessages((current) => ({ ...current, [requestId]: [...(current[requestId] ?? []), data as CustomMessage] }));
    setCustomDrafts((current) => ({ ...current, [requestId]: "" }));
  };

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
  const produtosFiltrados = useMemo(() => {
    const query = buscaProdutos.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    if (!query) return managedProducts;
    return managedProducts.filter((product) => `${product.nome} ${product.categoria} ${product.descricao} ${product.tag ?? ""}`.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(query));
  }, [buscaProdutos, managedProducts]);

  const clearImageDrafts = () => {
    productImages.forEach((image) => { if (image.file) URL.revokeObjectURL(image.preview); });
    setProductImages([]);
  };

  const closeProductForm = () => {
    clearImageDrafts();
    setFormOpen(false);
  };

  const addProductImages = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    const remaining = Math.max(0, 8 - productImages.length);
    if (selected.length > remaining) showToast("warning", `Cada produto pode ter até 8 imagens. Você ainda pode adicionar ${remaining}.`);
    const accepted: File[] = [];
    for (const file of selected.slice(0, remaining)) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
        showToast("error", `${file.name}: use JPG, PNG ou WebP de até 5 MB.`);
        continue;
      }
      accepted.push(file);
    }
    setProductImages((current) => [...current, ...accepted.map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file) }))]);
  };

  const makeCoverImage = (id: string) => setProductImages((current) => {
    const selected = current.find((image) => image.id === id);
    return selected ? [selected, ...current.filter((image) => image.id !== id)] : current;
  });

  const removeProductImage = (id: string) => setProductImages((current) => {
    const selected = current.find((image) => image.id === id);
    if (selected?.file) URL.revokeObjectURL(selected.preview);
    return current.filter((image) => image.id !== id);
  });

  const openNewProduct = () => {
    clearImageDrafts();
    setEditId(null);
    setNome(""); setCategoria("Acessórios"); setPreco(""); setPrecoDesconto(""); setQuantidade("1"); setCores([]); setKind("chaveiro"); setDestaqueHome(false); setFormOpen(true);
  };

  const openEditProduct = (product: ManagedProduct) => {
    clearImageDrafts();
    setProductImages((product.imagens ?? []).map((path) => ({ id: crypto.randomUUID(), path, preview: urlImagemProduto(path) })));
    setEditId(product.id); setNome(product.nome); setCategoria(product.categoria); setPreco(String(product.preco)); setPrecoDesconto(product.precoDesconto ? String(product.precoDesconto) : ""); setQuantidade(String(product.quantidade)); setCores([...product.cores]); setKind(product.kind); setDestaqueHome(Boolean(product.destaqueHome)); setFormOpen(true);
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedPrice = Number(preco.replace(",", "."));
    const parsedDiscount = precoDesconto.trim() ? Number(precoDesconto.replace(",", ".")) : undefined;
    const parsedQuantity = Math.max(0, Number.parseInt(quantidade, 10) || 0);
    if (!nome.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0 || (parsedDiscount !== undefined && (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0 || parsedDiscount >= parsedPrice))) return;
    const availableColors = [...new Set(cores.map((color) => color.trim()).filter(Boolean))];
    const existing = editId === null ? undefined : managedProducts.find((product) => product.id === editId);
    const base: Product = existing ?? {
      id: Date.now(), nome: nome.trim(), categoria, preco: parsedPrice, kind,
      descricao: "Produto impresso em 3D. Consulte o vendedor para mais detalhes.", material: "PLA", dimensoes: "A consultar", acabamento: "A consultar", avaliacao: 0, quantidadeAvaliacoes: 0, avaliacoes: [],
    };
    if (productImages.length > 8) {
      showToast("error", "Cada produto pode ter no máximo 8 imagens.");
      return;
    }
    const updated: ManagedProduct = { ...base, nome: nome.trim(), categoria, preco: parsedPrice, precoDesconto: parsedDiscount, kind, quantidade: parsedQuantity, cores: availableColors, visivel: existing?.visivel ?? true, destaqueHome, imagens: existing?.imagens ?? [] };
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user?.id || !sellerAllowed) {
      showToast("error", "Entre com a conta vendedora para salvar no Supabase.");
      return;
    }
    setSavingProduct(true);
    try {
      const result = existing
        ? await supabase.from("produtos").update(produtoParaBanco(updated)).eq("id", editId).select("*").single()
        : await supabase.from("produtos").insert({ ...produtoParaBanco(updated), vendedor_id: user.id }).select("*").single();
      if (result.error) {
        showToast("error", `Não foi possível salvar no Supabase: ${result.error.message}`);
        return;
      }
      const productId = Number((result.data as ProdutoBanco).id);
      const rememberCreatedProduct = () => {
        if (existing) return;
        const createdProduct = mapearProdutoBanco(result.data as ProdutoBanco);
        setEditId(productId);
        const next = [createdProduct, ...managedProducts.filter((product) => product.id !== productId)];
        setManagedProducts(next);
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(next));
      };
      const uploadedPaths: string[] = [];
      const finalPaths: string[] = [];
      for (const image of productImages) {
        if (image.path) {
          finalPaths.push(image.path);
          continue;
        }
        if (!image.file) continue;
        const extension = image.file.type === "image/png" ? "png" : image.file.type === "image/webp" ? "webp" : "jpg";
        const path = `${user.id}/${productId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).upload(path, image.file, { contentType: image.file.type, cacheControl: "31536000", upsert: false });
        if (uploadError) {
          if (uploadedPaths.length) await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(uploadedPaths);
          rememberCreatedProduct();
          showToast("error", `O produto foi salvo, mas uma imagem não pôde ser enviada: ${uploadError.message}`);
          return;
        }
        uploadedPaths.push(path);
        finalPaths.push(path);
      }
      const imageResult = await supabase.from("produtos").update({ imagens: finalPaths }).eq("id", productId).select("*").single();
      if (imageResult.error) {
        if (uploadedPaths.length) await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(uploadedPaths);
        rememberCreatedProduct();
        showToast("error", `O produto foi salvo, mas não foi possível atualizar as imagens: ${imageResult.error.message}`);
        return;
      }
      const removedPaths = (existing?.imagens ?? []).filter((path) => !finalPaths.includes(path));
      const { error: removeError } = removedPaths.length
        ? await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(removedPaths)
        : { error: null };
      const savedProduct = mapearProdutoBanco(imageResult.data as ProdutoBanco);
      productImages.forEach((image) => { if (image.file) URL.revokeObjectURL(image.preview); });
      setProductImages((savedProduct.imagens ?? []).map((path) => ({ id: crypto.randomUUID(), path, preview: urlImagemProduto(path) })));
      const next = existing ? managedProducts.map((product) => product.id === editId ? savedProduct : product) : [savedProduct, ...managedProducts];
      setManagedProducts(next);
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(next));
      setFormOpen(false);
      setPanel("produtos");
      if (removeError) showToast("warning", `As imagens foram atualizadas, mas alguns arquivos antigos não foram removidos: ${removeError.message}`);
      else showToast("success", existing ? "Produto e imagens atualizados no Supabase." : "Produto e imagens cadastrados no Supabase.");
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Não foi possível salvar o produto.");
    } finally {
      setSavingProduct(false);
    }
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

  const toggleHomeHighlight = async (id: number) => {
    const product = managedProducts.find((item) => item.id === id);
    const supabase = getSupabaseBrowserClient();
    if (!product || !supabase) return;
    const destaqueHome = !product.destaqueHome;
    const { error } = await supabase.from("produtos").update({ destaque_home: destaqueHome }).eq("id", id);
    if (error) {
      showToast("error", `Não foi possível atualizar o destaque: ${error.message}`);
      return;
    }
    const next = managedProducts.map((item) => item.id === id ? { ...item, destaqueHome } : item);
    setManagedProducts(next);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(next));
    showToast("success", destaqueHome ? "Produto incluído nas escolhas da loja." : "Produto removido das escolhas da loja.");
  };

  const saveHomeSettings = async () => {
    const limit = Number(limiteDestaques);
    if (!Number.isInteger(limit) || limit < 4 || limit > 24) {
      showToast("error", "Defina um limite entre 4 e 24 produtos.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setSavingHomeSettings(true);
    const { error } = await supabase.from("configuracoes_loja").upsert({ id: true, limite_destaques: limit }, { onConflict: "id" });
    setSavingHomeSettings(false);
    if (error) {
      showToast("error", `Não foi possível salvar o limite da home: ${error.message}`);
      return;
    }
    showToast("success", `A home exibirá até ${limit} produtos em destaque.`);
  };

  const atualizarEstadoPedido = async (order: StoreOrder, status: string) => {
    setUpdatingOrderId(order.id);
    const response = await fetch(`/api/pedidos/${encodeURIComponent(order.id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string; notificacaoSalva?: boolean; emailConfigurado?: boolean; emailEnviado?: boolean; erroEmail?: string | null };
    setUpdatingOrderId(null);
    if (!response.ok) {
      showToast("error", result.error ?? "Não foi possível atualizar o pedido.");
      return;
    }
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item));
    const notificationMessage = result.notificacaoSalva === false
      ? `Pedido atualizado. ${result.erroEmail ?? "Não foi possível confirmar as notificações."}`
      : result.emailEnviado
        ? `Pedido ${order.codigo} atualizado e comprador notificado por e-mail.`
        : result.erroEmail
          ? `Pedido atualizado. A notificação interna foi salva, mas o e-mail não foi enviado: ${result.erroEmail}`
          : !result.emailConfigurado
            ? "Pedido atualizado e notificação interna criada. Configure Resend para habilitar os e-mails."
            : `Pedido ${order.codigo} atualizado e notificação interna criada.`;
    showToast(result.notificacaoSalva === false ? "error" : "success", notificationMessage);
  };

  const enviarMensagemPedido = async (order: StoreOrder) => {
    const mensagem = (messageDrafts[order.id] ?? "").trim();
    const supabase = getSupabaseBrowserClient();
    if (!mensagem || !user?.id || !supabase) return;
    setSendingMessageId(order.id);
    const { data, error } = await supabase.from("mensagens_pedidos").insert({ pedido_id: order.id, remetente_id: user.id, mensagem }).select("id,pedido_id,remetente_id,mensagem,criado_em").single();
    setSendingMessageId(null);
    if (error) {
      showToast("error", `Não foi possível enviar a mensagem: ${error.message}`);
      return;
    }
    setOrderMessages((current) => ({ ...current, [order.id]: [...(current[order.id] ?? []), data as OrderMessage] }));
    setMessageDrafts((current) => ({ ...current, [order.id]: "" }));
    showToast("success", "Mensagem enviada ao cliente.");
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
      <MarketplaceHeader busca={buscaProdutos} onBuscaChange={(value) => { setBuscaProdutos(value); if (value.trim()) setPanel("produtos"); }} onBuscaEnviar={(value) => { setBuscaProdutos(value); setPanel("produtos"); }} catalogo={managedProducts} buscaLocal />
      <Container maxWidth={false} sx={{ flex: 1, width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, py: { xs: 2.5, sm: 4 } }}>
        <Paper elevation={0} sx={{ position: "relative", overflow: "hidden", mb: 3, p: { xs: 2.5, sm: 3.5, lg: 4.5 }, borderRadius: { xs: 2.75, sm: 3 }, border: 1, borderColor: "divider", color: "#fff", bgcolor: "#302443" }}>
          <Stack direction={{ xs: "column", sm: "row" }} sx={{ position: "relative", zIndex: 1, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, gap: 2 }}>
            <Box><Typography variant="overline" sx={{ color: "#d7c7ff", fontWeight: 800, letterSpacing: ".12em" }}>ÁREA DO VENDEDOR</Typography><Typography variant="h1" sx={{ color: "#fff", fontSize: { xs: "2rem", sm: "2.6rem" }, fontWeight: 850, lineHeight: 1.08, letterSpacing: "-.055em" }}>Painel da loja</Typography><Typography variant="body2" sx={{ color: "rgba(255,255,255,.74)", mt: .7 }}>Gerencie catálogo, estoque, avaliações e encomendas.</Typography></Box>
            {sellerAllowed && <Button variant="contained" color="secondary" endIcon={<ArrowForwardRounded />} onClick={openNewProduct} sx={{ minHeight: 42, color: (theme) => theme.palette.mode === "light" ? "#281d3c" : "#fff", fontWeight: 750, flexShrink: 0, "&:hover": { bgcolor: "#e2d7ff", color: "#281d3c" } }}>Cadastrar produto</Button>}
          </Stack>
        </Paper>

        {!user ? <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 }, textAlign: "center", borderRadius: 2.75 }}><Typography variant="h6" sx={{ fontWeight: 800 }}>Entre com uma conta autorizada</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>O painel é liberado pelo Admin LayerUp.</Typography><Button onClick={() => setAuthOpen(true)} variant="contained" sx={{ mt: 2 }}>Entrar</Button></Paper> : !sellerAllowed ? <Alert severity="warning" sx={{ borderRadius: 2.5 }}>Esta conta ainda não tem acesso ao painel. Peça ao Admin LayerUp para autorizar o e-mail cadastrado.</Alert> : <>
          <Stack direction="row" spacing={.8} sx={{ mb: 2.5, overflowX: "auto", pb: .5, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
            {[{ id: "resumo" as const, label: "Visão geral", icon: <StorefrontOutlined /> }, { id: "produtos" as const, label: "Produtos", icon: <Inventory2Outlined /> }, { id: "pedidos" as const, label: "Pedidos", icon: <ShoppingBagOutlined /> }, { id: "avaliacoes" as const, label: "Avaliações", icon: <ReviewsOutlined /> }, { id: "encomendas" as const, label: "Encomendas", icon: <WhatsApp /> }].map((item) => <Button key={item.id} onClick={() => setPanel(item.id)} startIcon={item.icon} color={panel === item.id ? "primary" : "inherit"} variant={panel === item.id ? "contained" : "outlined"} sx={{ minHeight: 42, flexShrink: 0, borderRadius: 2, whiteSpace: "nowrap" }}>{item.label}</Button>)}
          </Stack>
          {panel === "resumo" && <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4, minmax(0, 1fr))" }, gap: { xs: 1.2, sm: 2 } }}>
            {[{ label: "Produtos cadastrados", value: managedProducts.length, detail: `${visibleCount} visíveis`, icon: <Inventory2Outlined /> }, { label: "Estoque baixo", value: lowStockCount, detail: "3 unidades ou menos", icon: <StorefrontOutlined /> }, { label: "Pedidos", value: orders.length, detail: "compras registradas", icon: <ShoppingBagOutlined /> }, { label: "Encomendas", value: requests.length, detail: "solicitações personalizadas", icon: <WhatsApp /> }].map((metric) => <Paper key={metric.label} variant="outlined" sx={{ height: "100%", minHeight: 142, p: { xs: 1.6, sm: 2.3 }, borderRadius: { xs: 2.5, sm: 2.75 }, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 1.5, overflow: "hidden" }}><Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>{metric.label}</Typography><Box sx={{ width: 36, height: 36, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 2.2, bgcolor: "action.hover", color: "primary.main" }}>{metric.icon}</Box></Stack><Stack direction="row" sx={{ alignItems: "baseline", justifyContent: "space-between", gap: 1 }}><Typography variant="h4" sx={{ fontWeight: 850, lineHeight: 1 }}>{metric.value}</Typography><Typography variant="caption" color="text.secondary" sx={{ textAlign: "right" }}>{metric.detail}</Typography></Stack></Paper>)}
            <Paper variant="outlined" sx={{ gridColumn: "1 / -1", p: { xs: 2.2, sm: 3 }, borderRadius: 2.75 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Vitrine da home</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: .4 }}>A home prioriza suas escolhas, produtos em promoção e mais vendidos. Se faltar algum grupo, completa o limite com outros produtos visíveis.</Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2} sx={{ mt: 1.7, alignItems: { sm: "center" } }}>
                <TextField label="Máximo de destaques" type="number" value={limiteDestaques} onChange={(event) => setLimiteDestaques(event.target.value)} slotProps={{ htmlInput: { min: 4, max: 24, step: 1 } }} sx={{ width: { xs: "100%", sm: 210 } }} />
                <Button variant="contained" onClick={saveHomeSettings} disabled={savingHomeSettings}>{savingHomeSettings ? "Salvando..." : "Salvar limite"}</Button>
                <Button onClick={openNewProduct} startIcon={<AddRounded />} variant="outlined">Novo produto</Button>
                <Button onClick={() => setPanel("encomendas")} startIcon={<WhatsApp />} variant="text">Encomendas personalizadas</Button>
              </Stack>
            </Paper>
          </Box>}

          {panel === "produtos" && <Stack spacing={1.3}>
            {buscaProdutos.trim() && <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}><Typography variant="body2" color="text.secondary">{produtosFiltrados.length} {produtosFiltrados.length === 1 ? "produto encontrado" : "produtos encontrados"} para “{buscaProdutos.trim()}”</Typography><Button size="small" onClick={() => setBuscaProdutos("")}>Limpar busca</Button></Stack>}
            {!managedProducts.length && <Alert severity="info" sx={{ borderRadius: 2.5 }}>Seu catálogo está vazio. Cadastre um produto para começar a vender.</Alert>}
            {managedProducts.length > 0 && produtosFiltrados.length === 0 && <Alert severity="info" sx={{ borderRadius: 2.5 }}>Nenhum produto do seu catálogo corresponde a “{buscaProdutos.trim()}”.</Alert>}
            {produtosFiltrados.map((product) => <Paper key={product.id} variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: { xs: 2.25, sm: 2.5 }, display: "grid", gridTemplateColumns: { xs: "68px minmax(0,1fr)", sm: "100px minmax(0,1fr) auto" }, gap: { xs: 1.3, sm: 2 }, alignItems: "center", overflow: "hidden", opacity: product.visivel ? 1 : .68 }}>
              {product.imagens?.[0] ? <Box component="img" src={urlImagemProduto(product.imagens[0])} alt={product.nome} sx={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 2 }} /> : <ProductArt kind={product.kind} variant="mini" />}
              <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}><Stack direction="row" spacing={.8} sx={{ alignItems: "center", flexWrap: "wrap" }}><Typography variant="subtitle2" sx={{ minWidth: 0, fontWeight: 800, overflowWrap: "anywhere" }}>{product.nome}</Typography><Chip size="small" label={product.visivel ? "Visível" : "Oculto"} color={product.visivel ? "success" : "default"} />{product.destaqueHome && <Chip size="small" label="Escolha da loja" color="secondary" />}{product.precoDesconto && <Chip size="small" label="Em promoção" color="warning" />}</Stack><Typography variant="body2" color="text.secondary" sx={{ mt: .5, overflowWrap: "anywhere" }}>R$ {(product.precoDesconto ?? product.preco).toFixed(2).replace(".", ",")}{product.precoDesconto ? <Box component="span" sx={{ ml: .8, textDecoration: "line-through", opacity: .72 }}>R$ {product.preco.toFixed(2).replace(".", ",")}</Box> : null} · estoque {product.quantidade}</Typography><Stack direction="row" spacing={.75} sx={{ alignItems: "center", mt: 1, flexWrap: "wrap" }}>{product.cores.map((color) => <ProductColorSwatch key={color} color={color} size={25} />)}</Stack></Box>
              <Stack direction={{ xs: "row", sm: "column" }} sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, justifyContent: "flex-end", gap: .6 }}><Button size="small" onClick={() => toggleHomeHighlight(product.id)}>{product.destaqueHome ? "Remover da home" : "Destacar na home"}</Button><Button size="small" onClick={() => openEditProduct(product)}>Editar</Button><Button size="small" color={product.visivel ? "inherit" : "primary"} startIcon={product.visivel ? <VisibilityOffOutlined /> : <VisibilityOutlined />} onClick={() => toggleVisibility(product.id)}>{product.visivel ? "Ocultar" : "Exibir"}</Button></Stack>
            </Paper>)}
          </Stack>}

          {panel === "pedidos" && <Stack spacing={1.3}>
            <Box><Typography variant="h6" sx={{ fontWeight: 800 }}>Pedidos da loja</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .4 }}>A forma de pagamento foi informada pelo comprador; o pagamento continua presencial.</Typography></Box>
            {orders.length ? orders.map((order) => {
              const messages = orderMessages[order.id] ?? [];
              const valorTotal = Number(order.valor_total);
              return <Paper key={order.id} variant="outlined" sx={{ p: { xs: 1.5, sm: 2.25 }, borderRadius: { xs: 2.25, sm: 2.5 }, overflow: "hidden" }}>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1.2, flexWrap: "wrap" }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 850, overflowWrap: "anywhere" }}>Pedido {order.codigo}</Typography>
                    <Typography variant="caption" color="text.secondary">{new Date(order.criado_em).toLocaleString("pt-BR")}</Typography>
                  </Box>
                  <Chip size="small" color={order.status === "concluido" ? "success" : order.status === "cancelado" ? "default" : order.status === "aguardando_confirmacao" ? "warning" : "primary"} label={orderStatusLabels[order.status] ?? order.status.replaceAll("_", " ")} sx={{ fontWeight: 750, maxWidth: "100%" }} />
                </Stack>

                <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: .7, mt: 1.2 }}>
                  <Chip size="small" variant="outlined" label={paymentLabels[order.forma_pagamento] ?? "Pagamento presencial"} />
                  <Chip size="small" variant="outlined" label={order.forma_entrega === "retirada" ? "Retirada" : order.forma_entrega === "entrega" ? "Entrega" : "Combinar entrega"} />
                </Stack>

                <Box sx={{ mt: 1.8, pt: 1.5, borderTop: 1, borderColor: "divider" }}>
                  <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", gap: 1, mb: .9 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Itens do pedido</Typography>
                    <Typography variant="caption" color="text.secondary">{(order.itens_pedido ?? []).length} {(order.itens_pedido ?? []).length === 1 ? "item" : "itens"}</Typography>
                  </Stack>
                  <Stack spacing={.9} divider={<Divider flexItem />}>
                    {(order.itens_pedido ?? []).map((item, index) => <Stack key={`${order.id}-${index}`} direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1.5, py: .15 }}>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{item.nome_produto}</Typography>
                        <Typography variant="caption" color="text.secondary">{item.quantidade} unidade(s){item.cor ? ` · ${item.cor}` : ""} · R$ {Number(item.preco_unitario).toFixed(2).replace(".", ",")} cada</Typography>
                      </Box>
                      <Typography variant="body2" sx={{ flexShrink: 0, fontWeight: 750 }}>R$ {(Number(item.preco_unitario) * Number(item.quantidade)).toFixed(2).replace(".", ",")}</Typography>
                    </Stack>)}
                  </Stack>
                </Box>

                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1, mt: 1.5, p: 1.3, borderRadius: 2, bgcolor: "action.hover" }}>
                  <Typography variant="body2" color="text.secondary">Total do pedido</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 850, flexShrink: 0 }}>R$ {valorTotal.toFixed(2).replace(".", ",")}</Typography>
                </Stack>

                <Box sx={{ mt: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: .7, fontWeight: 750, textTransform: "uppercase", letterSpacing: ".06em" }}>Ações do pedido</Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} useFlexGap sx={{ gap: .8 }}>
                    {order.status === "aguardando_confirmacao" && <><Button size="small" variant="contained" disabled={updatingOrderId === order.id} onClick={() => void atualizarEstadoPedido(order, "aceito")}>Aceitar pedido</Button><Button size="small" color="error" disabled={updatingOrderId === order.id} onClick={() => void atualizarEstadoPedido(order, "cancelado")}>Cancelar pedido</Button></>}
                    {order.status === "aceito" && <><Button size="small" variant="contained" disabled={updatingOrderId === order.id} onClick={() => void atualizarEstadoPedido(order, "em_producao")}>Iniciar produção</Button><Button size="small" color="error" disabled={updatingOrderId === order.id} onClick={() => void atualizarEstadoPedido(order, "cancelado")}>Cancelar pedido</Button></>}
                    {order.status === "em_producao" && <Button size="small" variant="contained" color="success" disabled={updatingOrderId === order.id} onClick={() => void atualizarEstadoPedido(order, "concluido")}>Marcar como concluído</Button>}
                    {(order.status === "concluido" || order.status === "cancelado") && <Typography variant="body2" color="text.secondary" sx={{ py: .7 }}>{order.status === "concluido" ? "Pedido finalizado." : "Pedido cancelado."}</Typography>}
                  </Stack>
                </Box>

                <Accordion disableGutters elevation={0} sx={{ mt: 1.5, border: 1, borderColor: "divider", borderRadius: "12px !important", overflow: "hidden", "&:before": { display: "none" } }}>
                  <AccordionSummary expandIcon={<ExpandMoreRounded />} sx={{ minHeight: 48, px: 1.5, "& .MuiAccordionSummary-content": { my: .8 } }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Conversa com o comprador{messages.length ? ` · ${messages.length}` : ""}</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: { xs: 1.2, sm: 1.5 }, pt: 0, pb: 1.5 }}>
                    {messages.length > 0 && <Stack spacing={.8} sx={{ mb: 1.1, maxHeight: 280, overflowY: "auto" }}>
                      {messages.map((message) => <Box key={message.id} sx={{ alignSelf: message.remetente_id === user?.id ? "flex-end" : "flex-start", maxWidth: "92%", px: 1.2, py: .8, borderRadius: 1.8, bgcolor: message.remetente_id === user?.id ? "action.hover" : "primary.main", color: message.remetente_id === user?.id ? "text.primary" : "primary.contrastText" }}>
                        <Typography variant="caption" sx={{ display: "block", fontWeight: 750 }}>{message.remetente_id === user?.id ? "Você" : "Cliente"}</Typography><Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{message.mensagem}</Typography><Typography variant="caption" sx={{ opacity: .75 }}>{new Date(message.criado_em).toLocaleString("pt-BR")}</Typography>
                      </Box>)}
                    </Stack>}
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={.8}>
                      <TextField size="small" fullWidth multiline minRows={1} maxRows={4} label="Mensagem para o cliente" value={messageDrafts[order.id] ?? ""} onChange={(event) => setMessageDrafts((current) => ({ ...current, [order.id]: event.target.value }))} slotProps={{ htmlInput: { maxLength: 2000 } }} />
                      <Button variant="contained" endIcon={<SendRounded />} disabled={!messageDrafts[order.id]?.trim() || sendingMessageId === order.id} onClick={() => void enviarMensagemPedido(order)} sx={{ flexShrink: 0 }}>{sendingMessageId === order.id ? "Enviando..." : "Enviar"}</Button>
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              </Paper>;
            }) : <Alert severity="info" sx={{ borderRadius: 3, bgcolor: "action.hover", color: "text.primary", border: 1, borderColor: "divider", "& .MuiAlert-icon": { color: "info.main" }, "& .MuiAlert-message": { color: "text.primary" } }}>Os pedidos dos compradores aparecerão aqui.</Alert>}
          </Stack>}

          {panel === "avaliacoes" && <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: { xs: 2.25, sm: 2.5 } }}><Typography variant="h6" sx={{ fontWeight: 800 }}>Avaliações dos produtos</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .4, mb: 2 }}>Comentários enviados pelos compradores.</Typography>{reviews.length ? <Stack divider={<Divider flexItem />}>{reviews.map((review, index) => <Box key={`${review.productId}-${index}`} sx={{ py: 1.8 }}><Stack direction="row" sx={{ justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}><Typography variant="subtitle2" sx={{ minWidth: 0, fontWeight: 800, overflowWrap: "anywhere" }}>{productNames.get(review.productId) ?? "Produto removido"}</Typography><Rating value={review.rating} readOnly size="small" /></Stack>{review.variante && <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: .4 }}>{review.variante}</Typography>}<Typography variant="body2" color="text.secondary" sx={{ mt: .7, overflowWrap: "anywhere" }}>{review.comment}</Typography><Typography variant="caption" color="text.secondary">{review.date ?? "Avaliação recebida"}</Typography></Box>)}</Stack> : <Alert severity="info">As avaliações recebidas aparecerão aqui.</Alert>}</Paper>}

          {panel === "encomendas" && <Stack spacing={2}><WhatsappConnectionCard /><Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: { xs: 3, sm: 3.5 } }}><Typography variant="h6" sx={{ fontWeight: 800 }}>Solicitações personalizadas</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .4, mb: 2 }}>Acompanhe as ideias enviadas e converse com o comprador no espaço privado da solicitação.</Typography>{requests.length ? <Stack spacing={1.2}>{requests.map((request) => <Paper key={request.id} variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 3, bgcolor: "background.default" }}><Stack direction="row" sx={{ justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}><Typography sx={{ fontWeight: 800 }}>{request.nome} · {request.codigo}</Typography><Chip size="small" color="primary" label={request.status?.replaceAll("_", " ") ?? "aguardando orçamento"} /></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: .7 }}>{request.descricao}</Typography><Typography variant="caption" color="text.secondary">Medidas: {request.dimensoes || "não informadas"} · {request.data}</Typography>{(customFiles[request.id] ?? []).length > 0 && <Stack direction="row" useFlexGap sx={{ gap: .7, flexWrap: "wrap", mt: 1 }}>{customFiles[request.id].map((file) => <Button key={file.url} component="a" href={file.url} target="_blank" rel="noreferrer" size="small" variant="outlined">{file.name}</Button>)}</Stack>}<Stack spacing={.8} sx={{ mt: 1.5, maxHeight: 220, overflow: "auto" }}>{(customMessages[request.id] ?? []).map((message) => <Paper key={message.id} variant="outlined" sx={{ p: 1, alignSelf: message.remetente_id === user?.id ? "flex-end" : "flex-start", maxWidth: "90%" }}><Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>{message.mensagem}</Typography><Typography variant="caption" color="text.secondary">{new Date(message.criado_em).toLocaleString("pt-BR")}</Typography></Paper>)}</Stack><Stack direction="row" spacing={1} sx={{ mt: 1 }}><TextField size="small" fullWidth value={customDrafts[request.id] ?? ""} onChange={(event) => setCustomDrafts((current) => ({ ...current, [request.id]: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendCustomMessage(request.id); } }} placeholder="Responder ao comprador" inputProps={{ maxLength: 2000 }} /><Button variant="contained" aria-label="Enviar resposta" disabled={sendingCustomId === request.id || !(customDrafts[request.id] ?? "").trim()} onClick={() => void sendCustomMessage(request.id)}><SendRounded /></Button></Stack></Paper>)}</Stack> : <Alert severity="info" sx={{ borderRadius: 3 }}>Quando um comprador solicitar uma peça personalizada, ela aparecerá aqui.</Alert>}</Paper></Stack>}
        </>}
      </Container>
      <MarketplaceFooter />
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} description="Entre com a conta principal para acessar o painel do vendedor." />
      <Dialog open={formOpen} onClose={() => { if (!savingProduct) closeProductForm(); }} fullWidth maxWidth="md" scroll="paper" slotProps={{ paper: { sx: { mx: { xs: 1.5, sm: 2 }, width: { xs: "calc(100% - 24px)", sm: "100%" }, maxHeight: "min(92dvh, 900px)", borderRadius: { xs: 2.5, sm: 2.75 }, overflow: "hidden" } } }}>
        <Box component="form" onSubmit={saveProduct}>
          <DialogTitle component="div" sx={{ px: { xs: 2.5, sm: 3.5 }, pt: { xs: 1.5, sm: 1.75 }, pb: { xs: 1.75, sm: 2 }, borderBottom: 1, borderColor: "divider", bgcolor: "action.hover" }}>
            <Typography variant="overline" color="primary.main" sx={{ fontSize: ".65rem", lineHeight: 1.25, fontWeight: 800, letterSpacing: ".1em" }}>PAINEL DO VENDEDOR</Typography>
            <Typography variant="h6" sx={{ mt: .1, fontWeight: 820, letterSpacing: "-.025em", lineHeight: 1.25 }}>{editId === null ? "Cadastrar produto" : "Editar produto"}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: .3 }}>Preencha as informações da peça e escolha como ela aparece na loja.</Typography>
          </DialogTitle>
          <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pt: { xs: 4, sm: 5 }, pb: 2.5 }}>
            <Stack spacing={1.8}>
              <TextField label="Nome do produto" required value={nome} onChange={(event) => setNome(event.target.value)} fullWidth sx={{ mt: 1, "& .MuiOutlinedInput-input": { px: 2, py: 1.7 } }} />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField select label="Categoria" value={categoria} onChange={(event) => setCategoria(event.target.value)} fullWidth>{productCategories.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</TextField>
                <TextField select label="Tipo de peça" value={kind} onChange={(event) => setKind(event.target.value as Product["kind"])} fullWidth>{productKinds.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}</TextField>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField label="Preço (R$)" type="number" slotProps={{ htmlInput: { min: .01, step: .01 } }} required value={preco} onChange={(event) => setPreco(event.target.value)} fullWidth />
                <TextField label="Preço promocional (opcional)" type="number" slotProps={{ htmlInput: { min: .01, step: .01 } }} value={precoDesconto} onChange={(event) => setPrecoDesconto(event.target.value)} fullWidth />
              </Stack>
              <TextField label="Quantidade em estoque" type="number" slotProps={{ htmlInput: { min: 0, step: 1 } }} required value={quantidade} onChange={(event) => setQuantidade(event.target.value)} fullWidth />
              <Paper variant="outlined" sx={{ px: 1.5, py: .8, borderRadius: 2 }}>
                <FormControlLabel control={<Checkbox checked={destaqueHome} onChange={(event) => setDestaqueHome(event.target.checked)} />} label={<Typography variant="body2" sx={{ fontWeight: 700 }}>Incluir nas escolhas da loja na home</Typography>} />
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", ml: 4.3 }}>O produto também pode aparecer entre promoções e mais vendidos conforme a seleção automática.</Typography>
              </Paper>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 750 }}>Cores disponíveis</Typography>
                <Typography variant="caption" color="text.secondary">Selecione as cores que o cliente poderá escolher. Toque em uma cor selecionada para removê-la.</Typography>
                <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: { xs: 1, sm: 1.2 }, mt: 1.3 }}>
                  {productFormColorOptions.map(({ nome }) => {
                    const selected = cores.includes(nome);
                    return <Stack key={nome} spacing={.35} sx={{ width: 54, alignItems: "center" }}><ProductColorSwatch color={nome} selected={selected} onClick={() => setCores((current) => selected ? current.filter((color) => color !== nome) : [...current, nome])} size={36} /><Typography variant="caption" color="text.secondary" sx={{ fontSize: ".66rem", lineHeight: 1.15, textAlign: "center" }}>{nome}</Typography></Stack>;
                  })}
                  {cores.filter((color) => !productFormColorOptions.some((option) => option.nome === color)).map((color) => <Stack key={color} spacing={.35} sx={{ width: 54, alignItems: "center" }}><ProductColorSwatch color={color} selected onClick={() => setCores((current) => current.filter((item) => item !== color))} size={36} /><Typography variant="caption" color="text.secondary" sx={{ fontSize: ".66rem", lineHeight: 1.15, textAlign: "center", overflowWrap: "anywhere" }}>{color}</Typography></Stack>)}
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: .9 }}>
                  {cores.length ? `Selecionadas: ${cores.join(", ")}` : "Nenhuma cor selecionada."}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 1.7, flexWrap: "wrap" }}>
                  <Box component="input" type="color" aria-label="Escolher cor personalizada" value={customColor} onChange={(event) => setCustomColor(event.target.value.toLowerCase())} sx={{ width: 46, height: 42, p: .4, border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.paper", cursor: "pointer" }} />
                  <Typography variant="body2" color="text.secondary">{customColor.toUpperCase()}</Typography>
                  <Button size="small" variant="outlined" disabled={cores.includes(customColor.toUpperCase())} onClick={() => setCores((current) => current.includes(customColor.toUpperCase()) ? current : [...current, customColor.toUpperCase()])} sx={{ borderRadius: 2 }}>Adicionar cor personalizada</Button>
                </Stack>
              </Box>
              <Divider />
              <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, gap: 1 }}>
                <Box><Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Imagens do produto</Typography><Typography variant="caption" color="text.secondary">Até 8 imagens JPG, PNG ou WebP de até 5 MB cada. A primeira imagem será a capa.</Typography></Box>
                <Button component="label" variant="outlined" startIcon={<PhotoCameraOutlined />} disabled={productImages.length >= 8 || savingProduct} sx={{ flexShrink: 0 }}>
                  Adicionar imagens
                  <input hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addProductImages} />
                </Button>
              </Stack>
              {productImages.length > 0 && <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 1.2 }}>
                {productImages.map((image, index) => <Paper key={image.id} variant="outlined" sx={{ position: "relative", overflow: "hidden", borderRadius: 2.5, outline: "2px solid", outlineColor: index === 0 ? "primary.main" : "transparent" }}>
                  <Box component="img" src={image.preview} alt={`Imagem ${index + 1} de ${nome || "produto"}`} sx={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover", bgcolor: "action.hover" }} />
                  {index === 0 ? <Chip size="small" color="primary" label="Capa" sx={{ position: "absolute", top: 6, left: 6, height: 24, fontWeight: 750 }} /> : <Button size="small" onClick={() => makeCoverImage(image.id)} sx={{ position: "absolute", top: 4, left: 4, px: .8, minWidth: 0, bgcolor: "background.paper", "&:hover": { bgcolor: "background.paper" } }}>Definir capa</Button>}
                  <IconButton aria-label={`Remover imagem ${index + 1}`} size="small" onClick={() => removeProductImage(image.id)} sx={{ position: "absolute", top: 4, right: 4, bgcolor: "background.paper", "&:hover": { bgcolor: "background.paper", color: "error.main" } }}><CloseRounded fontSize="small" /></IconButton>
                </Paper>)}
              </Box>}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, py: 2, borderTop: 1, borderColor: "divider", gap: .8, flexWrap: "wrap" }}><Button onClick={closeProductForm} color="inherit" disabled={savingProduct}>Cancelar</Button><Button type="submit" variant="contained" disabled={savingProduct} sx={{ minHeight: 42, px: 2.2 }}>{savingProduct ? "Salvando..." : "Salvar produto"}</Button></DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
