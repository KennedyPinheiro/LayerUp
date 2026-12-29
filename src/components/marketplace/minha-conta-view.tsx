"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AccountCircleOutlined from "@mui/icons-material/AccountCircleOutlined";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import FavoriteBorderRounded from "@mui/icons-material/FavoriteBorderRounded";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import LockResetOutlined from "@mui/icons-material/LockResetOutlined";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import PhotoCameraOutlined from "@mui/icons-material/PhotoCameraOutlined";
import RateReviewOutlined from "@mui/icons-material/RateReviewOutlined";
import SaveOutlined from "@mui/icons-material/SaveOutlined";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AuthDialog from "./auth-dialog";
import MarketplaceFooter from "./marketplace-footer";
import MarketplaceHeader from "./marketplace-header";
import ProductArt from "./product-art";
import { urlImagemProduto } from "@/lib/product-images";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { produtos } from "@/lib/products";
import { useToast } from "@/components/ui/toast-provider";
import { useFavorites } from "./favorites-provider";
import { reviewIntentKey } from "@/lib/review-intent";
import { mapearProdutoBanco, type ProdutoBanco } from "@/lib/catalog";

type Section = "dados" | "compras" | "favoritos" | "avaliacoes";
type SavedReview = { productId: number; rating: number; comment: string; date: string };
type ProfileUser = { id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> };
type SavedOrder = { id: string; usuarioId: string; data: string; total: number; status: string; entrega: string; pagamento?: string; itens: Array<{ productId: number; quantity: number; color?: string; nomeProduto?: string; precoUnitario?: number }> };
type OrderMessage = { id: number; pedido_id: string; remetente_id: string; mensagem: string; criado_em: string };

const REVIEWS_KEY = "layerup-avaliacoes";
const ORDERS_KEY = "layerup-pedidos";
const paymentLabels: Record<string, string> = { a_combinar: "A combinar", presencial: "Presencial", pix: "Pix", dinheiro: "Dinheiro", cartao_debito: "Cartão de débito", cartao_credito: "Cartão de crédito" };
const sections: Array<{ id: Section; label: string; icon: typeof AccountCircleOutlined }> = [
  { id: "dados", label: "Minha conta", icon: AccountCircleOutlined },
  { id: "compras", label: "Minhas compras", icon: Inventory2Outlined },
  { id: "favoritos", label: "Favoritos", icon: FavoriteBorderRounded },
  { id: "avaliacoes", label: "Minhas avaliações", icon: RateReviewOutlined },
];

function formatarTelefone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (!digits) return "";
  if (digits.length < 3) return `(${digits}`;
  const ddd = digits.slice(0, 2);
  const numero = digits.slice(2);
  if (digits.length <= 10) {
    if (numero.length <= 4) return `(${ddd}) ${numero}`;
    return `(${ddd}) ${numero.slice(0, 4)}-${numero.slice(4)}`;
  }
  if (numero.length <= 5) return `(${ddd}) ${numero}`;
  return `(${ddd}) ${numero.slice(0, 5)}-${numero.slice(5)}`;
}

export default function MinhaContaView({ initialSection = "dados" }: { initialSection?: Section }) {
  const [section, setSection] = useState<Section>(initialSection);
  const [orderFilter, setOrderFilter] = useState("todos");
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [authOpen, setAuthOpen] = useState(true);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [fotoPerfil, setFotoPerfil] = useState("");
  const [fotoUrl, setFotoUrl] = useState("");
  const { ids: favorites, toggle: toggleFavorite } = useFavorites();
  const [reviews, setReviews] = useState<SavedReview[]>([]);
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [orderMessages, setOrderMessages] = useState<Record<string, OrderMessage[]>>({});
  const [catalogo, setCatalogo] = useState(produtos);
  const [saving, setSaving] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState("");
  const [senhaNova, setSenhaNova] = useState("");
  const [confirmarSenhaNova, setConfirmarSenhaNova] = useState("");
  const { showToast } = useToast();
  const router = useRouter();

  useEffect(() => {
    try {
      const storedReviews: unknown = JSON.parse(localStorage.getItem(REVIEWS_KEY) ?? "[]");
      if (Array.isArray(storedReviews)) setReviews(storedReviews.filter((item): item is SavedReview => item && Number.isInteger(item.productId) && typeof item.rating === "number" && typeof item.comment === "string"));
      const storedOrders: unknown = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]");
      if (Array.isArray(storedOrders)) setOrders(storedOrders.filter((order): order is SavedOrder => order && typeof order.id === "string" && typeof order.usuarioId === "string" && Array.isArray(order.itens)));
      const sellerProducts: unknown = JSON.parse(localStorage.getItem("layerup-vendedor-produtos") ?? "null");
      if (Array.isArray(sellerProducts)) setCatalogo(sellerProducts.filter((product) => product && product.visivel !== false && typeof product.id === "number"));
    } catch {
      localStorage.removeItem(REVIEWS_KEY);
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;
    void supabase.rpc("layerup_listar_produtos_visiveis", { p_produto_id: null }).then(({ data, error }) => {
      if (!active || error) return;
      setCatalogo(((data ?? []) as ProdutoBanco[]).map(mapearProdutoBanco));
    });
    const applyUser = (current: ProfileUser | null) => {
      if (!active) return;
      setUser(current);
      const metadata = current?.user_metadata ?? {};
      setNome(String(metadata.nome ?? metadata.full_name ?? metadata.name ?? ""));
      setTelefone(String(metadata.telefone ?? ""));
      if (current) {
        setAuthOpen(false);
        void supabase.from("perfis").select("nome,telefone,foto_perfil").eq("id", current.id).maybeSingle().then(async ({ data }) => {
          if (!active || !data) return;
          setNome(data.nome || String(metadata.nome ?? metadata.full_name ?? metadata.name ?? ""));
          setTelefone(formatarTelefone(data.telefone ?? String(metadata.telefone ?? "")));
          setFotoPerfil(data.foto_perfil ?? "");
          if (data.foto_perfil) {
            const { data: signed } = await supabase.storage.from("fotos-perfil").createSignedUrl(data.foto_perfil, 60 * 60);
            if (active && signed?.signedUrl) setFotoUrl(signed.signedUrl);
          } else {
            setFotoUrl("");
          }
        });
        void (async () => {
          const { data: orderRows, error } = await supabase.from("pedidos").select("id,codigo,status,forma_entrega,forma_pagamento,valor_total,criado_em").eq("comprador_id", current.id).order("criado_em", { ascending: false });
          if (error || !orderRows || !active) return;
          const ids = orderRows.map((order: { id: string }) => order.id);
          const { data: itemRows } = ids.length
            ? await supabase.from("itens_pedido").select("pedido_id,produto_id,nome_produto,cor,quantidade,preco_unitario").in("pedido_id", ids)
            : { data: [] };
          const { data: messageRows } = ids.length
            ? await supabase.from("mensagens_pedidos").select("id,pedido_id,remetente_id,mensagem,criado_em").in("pedido_id", ids).order("criado_em", { ascending: true })
            : { data: [] };
          const { data: reviewRows } = await supabase.from("avaliacoes").select("produto_id,nota,comentario,criado_em").eq("comprador_id", current.id).order("criado_em", { ascending: false });
          if (!active) return;
          const orderCodes = new Map(orderRows.map((order: { id: string; codigo: string }) => [order.id, order.codigo]));
          setOrderMessages((messageRows ?? []).reduce((grouped: Record<string, OrderMessage[]>, message: OrderMessage) => {
            const code = orderCodes.get(message.pedido_id);
            if (code) grouped[code] = [...(grouped[code] ?? []), message];
            return grouped;
          }, {}));
          setOrders(orderRows.map((order: { id: string; codigo: string; status: string; forma_entrega: string; forma_pagamento: string; valor_total: number; criado_em: string }) => ({
            id: order.codigo,
            usuarioId: current.id,
            data: order.criado_em,
            total: Number(order.valor_total),
            status: order.status,
            entrega: order.forma_entrega,
            pagamento: order.forma_pagamento,
            itens: (itemRows ?? []).filter((item: { pedido_id: string }) => item.pedido_id === order.id).map((item: { produto_id: number | null; nome_produto: string; quantidade: number; cor: string; preco_unitario: number }) => ({ productId: Number(item.produto_id), quantity: Number(item.quantidade), color: item.cor, nomeProduto: item.nome_produto, precoUnitario: Number(item.preco_unitario) })),
          })));
          setReviews((reviewRows ?? []).map((review: { produto_id: number; nota: number; comentario: string; criado_em: string }) => ({ productId: Number(review.produto_id), rating: Number(review.nota), comment: review.comentario, date: new Date(review.criado_em).toLocaleDateString("pt-BR") })));
        })();
      }
    };
    void supabase.auth.getUser().then(({ data }) => applyUser(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => applyUser(session?.user ?? null));
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const displayName = nome || user?.email?.split("@")[0] || "Cliente LayerUp";
  const favoritesProducts = catalogo.filter((product) => favorites.includes(product.id));
  const userOrders = orders.filter((order) => order.usuarioId === user?.id && (
    orderFilter === "todos" ||
    (orderFilter === "aguardando" && order.status === "aguardando_confirmacao") ||
    order.status === orderFilter
  ));
  const reviewedProductIds = new Set(reviews.map((review) => review.productId));

  const abrirAvaliacaoDoPedido = (productId: number) => {
    try {
      sessionStorage.setItem(reviewIntentKey(productId), "1");
    } catch {
      showToast("error", "Não foi possível iniciar a avaliação neste navegador.");
      return;
    }
    router.push(`/produto/${productId}#avaliacoes`);
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setSaving(true);
    const { data: { user: currentUser }, error: authError } = await supabase.auth.getUser();
    const { error: profileError } = currentUser
      ? await supabase.from("perfis").upsert({ id: currentUser.id, nome: nome.trim(), telefone: telefone.trim() })
      : { error: authError ?? new Error("Entre na sua conta para salvar o perfil.") };
    setSaving(false);
    if (profileError) showToast("error", `Não foi possível salvar: ${profileError.message}`);
    else {
      window.dispatchEvent(new Event("layerup:profile-updated"));
      showToast("success", "Seus dados foram atualizados.");
    }
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      showToast("error", "Entre na sua conta para trocar a senha.");
      return;
    }
    if (!senhaAtual || !senhaNova || !confirmarSenhaNova) {
      showToast("error", "Preencha os três campos de senha.");
      return;
    }
    if (senhaNova !== confirmarSenhaNova) {
      showToast("error", "A nova senha e a confirmação não coincidem.");
      return;
    }
    if (senhaNova.length < 8) {
      showToast("error", "A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Não foi possível conectar ao Supabase.");
      return;
    }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: senhaNova, current_password: senhaAtual });
      if (error) {
        showToast("error", `Não foi possível trocar a senha: ${error.message}`);
        return;
      }
      setSenhaAtual("");
      setSenhaNova("");
      setConfirmarSenhaNova("");
      showToast("success", "Sua senha foi alterada.");
    } catch {
      showToast("error", "Não foi possível trocar a senha agora. Tente novamente.");
    } finally {
      setSavingPassword(false);
    }
  };

  const uploadPhoto = async (event: FormEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      showToast("error", "Escolha uma imagem JPG, PNG ou WebP de até 2 MB.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      showToast("error", "Entre na sua conta para atualizar a foto.");
      return;
    }
    setSavingPhoto(true);
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const nextPath = `${user.id}/avatar.${extension}`;
    const { error: uploadError } = await supabase.storage.from("fotos-perfil").upload(nextPath, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
    if (uploadError) {
      setSavingPhoto(false);
      showToast("error", `Não foi possível enviar a foto: ${uploadError.message}`);
      return;
    }
    const { error: profileError } = await supabase.from("perfis").upsert({ id: user.id, nome: nome.trim(), telefone: telefone.trim(), foto_perfil: nextPath });
    if (profileError) {
      setSavingPhoto(false);
      showToast("error", `A imagem foi enviada, mas não foi possível salvar o perfil: ${profileError.message}`);
      return;
    }
    if (fotoPerfil && fotoPerfil !== nextPath) {
      await supabase.storage.from("fotos-perfil").remove([fotoPerfil]);
    }
    const { data: signed, error: signedError } = await supabase.storage.from("fotos-perfil").createSignedUrl(nextPath, 60 * 60);
    setFotoPerfil(nextPath);
    if (signed?.signedUrl) setFotoUrl(signed.signedUrl);
    window.dispatchEvent(new Event("layerup:profile-updated"));
    setSavingPhoto(false);
    if (signedError) showToast("warning", `Foto salva. Atualize a página se ela não aparecer: ${signedError.message}`);
    else showToast("success", "Foto de perfil atualizada.");
  };

  const removePhoto = async () => {
    if (!user || !fotoPerfil) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setSavingPhoto(true);
    const { error: profileError } = await supabase.from("perfis").upsert({ id: user.id, nome: nome.trim(), telefone: telefone.trim(), foto_perfil: "" });
    if (profileError) {
      setSavingPhoto(false);
      showToast("error", `Não foi possível remover a foto: ${profileError.message}`);
      return;
    }
    const { error: removeError } = await supabase.storage.from("fotos-perfil").remove([fotoPerfil]);
    setFotoPerfil("");
    setFotoUrl("");
    window.dispatchEvent(new Event("layerup:profile-updated"));
    setSavingPhoto(false);
    if (removeError) showToast("warning", `Foto removida do perfil; não foi possível apagar o arquivo: ${removeError.message}`);
    else showToast("success", "Foto de perfil removida.");
  };

  const removeFavorite = async (id: number) => {
    if (favorites.includes(id)) await toggleFavorite(id);
  };

  const signOut = async () => {
    const { error } = await getSupabaseBrowserClient()?.auth.signOut() ?? { error: null };
    setUser(null);
    if (error) showToast("error", `Não foi possível encerrar a sessão: ${error.message}`);
    else showToast("success", "Você saiu da sua conta.");
    router.replace("/");
    router.refresh();
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
      <MarketplaceHeader busca="" onBuscaChange={() => undefined} />
      <Container maxWidth={false} sx={{ boxSizing: "border-box", flex: 1, width: "100%", minWidth: 0, px: { xs: 1, sm: 3, md: 4, lg: 5, xl: 7 }, py: { xs: 1.5, sm: 3, lg: 4 } }}>
        <Paper elevation={0} sx={{ position: "relative", overflow: "hidden", mb: { xs: 2.5, sm: 4 }, p: { xs: 2, sm: 3, lg: 4 }, borderRadius: { xs: 2.5, sm: 3 }, border: 1, borderColor: "divider", color: "#fff", bgcolor: "#302443" }}>
          <Stack direction={{ xs: "column", sm: "row" }} sx={{ position: "relative", zIndex: 1, alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between", gap: 2 }}>
            <Box><Typography variant="overline" sx={{ color: "#d7c7ff", fontWeight: 800, letterSpacing: ".12em" }}>SUA ÁREA LAYERUP</Typography><Typography variant="h1" sx={{ color: "#fff", fontSize: { xs: "2rem", sm: "2.5rem" }, fontWeight: 850, lineHeight: 1.08, letterSpacing: "-.055em" }}>Minha conta</Typography><Typography variant="body2" sx={{ color: "rgba(255,255,255,.74)", mt: .7 }}>Acompanhe seus pedidos e gerencie seus dados.</Typography></Box>
            {user && <Stack direction="row" spacing={.8} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center", width: { xs: "100%", sm: "auto" } }}>{["vendedor", "admin"].includes(String(user.app_metadata?.tipo_perfil)) && <Button component={Link} href="/painel-vendedor" variant="contained" color="secondary" endIcon={<ArrowForwardRounded />} sx={{ minHeight: 42, color: (theme) => theme.palette.mode === "light" ? "#281d3c" : "#fff", fontWeight: 750, flex: { xs: "1 1 auto", sm: "0 0 auto" }, "&:hover": { bgcolor: "#e2d7ff", color: "#281d3c" } }}>Painel vendedor</Button>}<Button onClick={signOut} variant="outlined" color="inherit" startIcon={<LogoutRounded />} sx={{ borderRadius: 2, minHeight: 42, flex: { xs: "1 1 auto", sm: "0 0 auto" }, borderColor: "rgba(255,255,255,.35)", color: "#fff", "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,.08)" } }}>Sair</Button></Stack>}
          </Stack>
        </Paper>

        {user ? (
          <Box sx={{ boxSizing: "border-box", display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "250px minmax(0, 1fr)" }, gap: { xs: 1.2, sm: 2.5, lg: 3 }, alignItems: "start", minWidth: 0, width: "100%" }}>
            <Paper variant="outlined" sx={{ p: { xs: 1, sm: 1.7 }, borderRadius: { xs: 2, sm: 2.5 }, position: { lg: "sticky" }, top: { lg: 104 }, minWidth: 0, overflow: "hidden", boxShadow: "0 8px 28px rgba(42,30,64,.035)" }}>
              <Stack direction="row" spacing={1.2} sx={{ alignItems: "center", px: { xs: .5, sm: 1 }, py: { xs: .8, sm: 1.5 }, mb: { xs: .8, sm: 1.2 }, minWidth: 0 }}>
                <Avatar src={fotoUrl || undefined} alt={displayName} sx={{ width: { xs: 38, sm: 40 }, height: { xs: 38, sm: 40 }, flexShrink: 0, bgcolor: "secondary.main", color: "primary.main", fontWeight: 800 }}>{displayName.slice(0, 1).toUpperCase()}</Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 800 }}>{displayName}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>{user.email}</Typography>
                </Box>
              </Stack>
              <Divider sx={{ mb: 1.3 }} />
              <Box component="nav" aria-label="Seções da conta" sx={{ display: { xs: "grid", sm: "flex" }, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))" }, flexDirection: { sm: "row", lg: "column" }, gap: { xs: .5, sm: .75 }, width: "100%", minWidth: 0, overflowX: { xs: "hidden", sm: "auto", lg: "visible" }, pb: { xs: 0, sm: .5, lg: 0 }, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
                {sections.map(({ id, label, icon: Icon }) => (
                  <Button key={id} onClick={() => setSection(id)} color={section === id ? "primary" : "inherit"} startIcon={<Icon fontSize="small" />} sx={{ boxSizing: "border-box", width: { xs: "100%", sm: "auto", lg: "100%" }, minWidth: { xs: 0, sm: 138, lg: 0 }, flexShrink: 0, justifyContent: "flex-start", textAlign: "left", borderRadius: 1.8, px: { xs: .8, sm: 1.35 }, py: { xs: .8, sm: 1.1 }, minHeight: { xs: 42, sm: 44 }, bgcolor: section === id ? "action.hover" : "transparent", fontSize: { xs: ".75rem", sm: ".875rem" }, fontWeight: section === id ? 800 : 600, whiteSpace: { xs: "normal", sm: "nowrap" }, lineHeight: 1.3, "& .MuiButton-startIcon": { mr: { xs: .6, sm: 1 } } }}>{label}</Button>
                ))}
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ boxSizing: "border-box", width: "100%", p: { xs: 1.5, sm: 2.5, lg: 3 }, borderRadius: { xs: 2, sm: 2.5 }, minHeight: { xs: 0, sm: 430 }, minWidth: 0, overflow: "hidden", boxShadow: "0 8px 28px rgba(42,30,64,.035)" }}>
              {section === "dados" && <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" }, gap: { xs: 2.5, lg: 3 }, alignItems: "start", minWidth: 0 }}>
                <Box component="form" onSubmit={saveProfile} sx={{ minWidth: 0, width: "100%" }}>
                <Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.035em" }}>Dados da conta</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 3 }}>Mantenha suas informações atualizadas para facilitar o contato sobre pedidos e entregas.</Typography>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" }, mb: 3, p: { xs: 1.8, sm: 2 }, border: 1, borderColor: "divider", borderRadius: 2.5, maxWidth: 780 }}>
                  <Avatar src={fotoUrl || undefined} alt={displayName} sx={{ width: 72, height: 72, bgcolor: "secondary.main", color: "primary.main", fontSize: 28, fontWeight: 800 }}>{displayName.slice(0, 1).toUpperCase()}</Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Foto de perfil</Typography>
                    <Typography variant="caption" color="text.secondary">JPG, PNG ou WebP · até 2 MB</Typography>
                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", mt: 1 }}>
                      <Button component="label" variant="outlined" size="small" disabled={savingPhoto} startIcon={<PhotoCameraOutlined />} sx={{ borderRadius: 2 }}>
                        {savingPhoto ? "Enviando..." : fotoPerfil ? "Trocar foto" : "Adicionar foto"}
                        <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} />
                      </Button>
                      {fotoPerfil && <Button size="small" color="inherit" disabled={savingPhoto} onClick={removePhoto} startIcon={<DeleteOutlineRounded />} sx={{ borderRadius: 2 }}>Remover</Button>}
                    </Stack>
                  </Box>
                </Stack>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: { xs: 1.5, sm: 2 }, width: "100%", maxWidth: 780, minWidth: 0 }}>
                  <TextField label="Nome completo" value={nome} onChange={(event) => setNome(event.target.value)} autoComplete="name" fullWidth />
                  <TextField label="E-mail" value={user.email ?? ""} disabled fullWidth helperText="O e-mail de acesso não pode ser alterado aqui." />
                  <TextField label="Telefone / WhatsApp" type="tel" value={telefone} onChange={(event) => setTelefone(formatarTelefone(event.target.value))} autoComplete="tel-national" slotProps={{ htmlInput: { inputMode: "tel", maxLength: 15 } }} placeholder="(11) 99999-9999" fullWidth />
                </Box>
                <Button type="submit" variant="contained" disabled={saving} startIcon={<SaveOutlined />} sx={{ mt: 2.5, borderRadius: 2.5, minHeight: 44, px: 2.5 }}>{saving ? "Salvando..." : "Salvar alterações"}</Button>
                </Box>

                <Box component="form" onSubmit={changePassword} sx={{ minWidth: 0, width: "100%", pt: { xs: 2.5, lg: 0 }, borderTop: { xs: 1, lg: 0 }, borderColor: "divider" }}>
                <Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.035em" }}>Segurança da conta</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 2.5 }}>Informe sua senha atual e escolha uma nova senha com pelo menos 8 caracteres.</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: { xs: 1.5, sm: 2 }, width: "100%", maxWidth: 780, minWidth: 0 }}>
                  <TextField label="Senha atual" type="password" value={senhaAtual} onChange={(event) => setSenhaAtual(event.target.value)} autoComplete="current-password" required fullWidth />
                  <Box sx={{ display: { xs: "none", sm: "block" } }} />
                  <TextField label="Nova senha" type="password" value={senhaNova} onChange={(event) => setSenhaNova(event.target.value)} autoComplete="new-password" slotProps={{ htmlInput: { minLength: 8 } }} required fullWidth />
                  <TextField label="Confirme a nova senha" type="password" value={confirmarSenhaNova} onChange={(event) => setConfirmarSenhaNova(event.target.value)} autoComplete="new-password" slotProps={{ htmlInput: { minLength: 8 } }} required fullWidth />
                </Box>
                <Button type="submit" variant="outlined" disabled={savingPassword} startIcon={<LockResetOutlined />} sx={{ mt: 2.5, borderRadius: 2.5, minHeight: 44, px: 2.5 }}>{savingPassword ? "Alterando..." : "Trocar senha"}</Button>
                </Box>
              </Box>}

              {section === "compras" && <Box>
                <Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.035em" }}>Minhas compras</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 3 }}>Histórico e andamento dos seus pedidos.</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1, mb: 3 }}>
                  {[{ id: "todos", label: "Todos" }, { id: "aguardando", label: "Aguardando" }, { id: "em_producao", label: "Em produção" }, { id: "concluido", label: "Concluídos" }].map(({ id, label }) => <Chip key={id} label={label} onClick={() => setOrderFilter(id)} variant={orderFilter === id ? "filled" : "outlined"} color={orderFilter === id ? "primary" : "default"} sx={{ justifyContent: "center", fontWeight: 700, cursor: "pointer" }} />)}
                </Box>
                {userOrders.length ? <Stack spacing={1.5}>
                  {userOrders.map((order) => {
                    const reviewItems = [...new Map(order.itens.filter((item) => item.productId > 0 && !reviewedProductIds.has(item.productId)).map((item) => [item.productId, item])).values()];
                    return <Paper key={order.id} variant="outlined" sx={{ p: { xs: 1.4, sm: 2 }, borderRadius: { xs: 2.25, sm: 2.5 }, overflow: "hidden", minWidth: 0 }}>
                    <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", gap: 1.2, mb: 1.5 }}>
                      <Box><Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Pedido {order.id}</Typography><Typography variant="caption" color="text.secondary">{new Date(order.data).toLocaleDateString("pt-BR")} · pagamento presencial · {paymentLabels[order.pagamento ?? ""] ?? "forma a combinar"}</Typography></Box>
                      <Chip size="small" color={order.status === "concluido" ? "success" : "primary"} label={order.status.replaceAll("_", " ")} sx={{ alignSelf: { xs: "flex-start", sm: "center" }, textTransform: "capitalize", fontWeight: 700 }} />
                    </Stack>
                    <Stack spacing={.8} divider={<Divider flexItem />}>
                      {order.itens.map((item) => {
                        const product = catalogo.find((candidate) => candidate.id === item.productId);
                        const name = item.nomeProduto ?? product?.nome;
                        const unitPrice = item.precoUnitario ?? (product ? product.precoDesconto ?? product.preco : undefined);
                        return name && unitPrice !== undefined ? <Stack key={`${item.productId}-${item.color ?? ""}`} direction="row" sx={{ justifyContent: "space-between", gap: 1 }}><Typography variant="body2" color="text.secondary" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.quantity} × {name}{item.color ? ` · ${item.color}` : ""}</Typography><Typography variant="body2" sx={{ flexShrink: 0, fontWeight: 700 }}>R$ {(unitPrice * item.quantity).toFixed(2).replace(".", ",")}</Typography></Stack> : null;
                      })}
                    </Stack>
                    {(orderMessages[order.id] ?? []).length > 0 && <Paper variant="outlined" sx={{ mt: 1.3, p: { xs: 1.2, sm: 1.5 }, borderRadius: 2, bgcolor: "action.hover" }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: .8 }}>Mensagens da loja</Typography>
                      <Stack spacing={.8}>{(orderMessages[order.id] ?? []).map((message) => <Box key={message.id} sx={{ px: 1.2, py: .8, borderRadius: 1.8, bgcolor: "background.paper" }}><Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{message.mensagem}</Typography><Typography variant="caption" color="text.secondary">{new Date(message.criado_em).toLocaleString("pt-BR")}</Typography></Box>)}</Stack>
                    </Paper>}
                    {order.status === "concluido" && reviewItems.length > 0 && <Paper variant="outlined" sx={{ mt: 1.5, p: { xs: 1.2, sm: 1.5 }, borderRadius: 2, borderColor: "primary.light", bgcolor: "action.hover" }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Como foi sua experiência?</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: .2, mb: .8 }}>Avalie os produtos deste pedido concluído.</Typography>
                      <Stack spacing={.5}>
                        {reviewItems.map((item) => <Stack key={item.productId} direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, minWidth: 0 }}>
                          <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: "anywhere", fontWeight: 650 }}>{item.nomeProduto ?? catalogo.find((product) => product.id === item.productId)?.nome ?? "Produto"}{item.color ? ` · ${item.color}` : ""}</Typography>
                          <Button size="small" variant="contained" startIcon={<RateReviewOutlined />} onClick={() => abrirAvaliacaoDoPedido(item.productId)} sx={{ flexShrink: 0, minHeight: 36 }}>Avaliar</Button>
                        </Stack>)}
                      </Stack>
                    </Paper>}
                    <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, gap: .5, mt: 1.5 }}><Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>Retirada / entrega: {order.entrega}</Typography><Typography variant="subtitle2" sx={{ fontWeight: 850 }}>Total R$ {order.total.toFixed(2).replace(".", ",")}</Typography></Stack>
                  </Paper>;
                  })}
                </Stack> : <Box sx={{ py: { xs: 5, sm: 8 }, px: { xs: 1.5, sm: 2 }, textAlign: "center", border: 1, borderColor: "divider", borderStyle: "dashed", borderRadius: 2.75 }}>
                  <Inventory2Outlined sx={{ fontSize: 42, color: "primary.main", mb: 1 }} />
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>Suas compras aparecerão aqui</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: .6, mb: 2 }}>Quando você fizer um pedido, poderá acompanhar cada etapa por esta tela.</Typography>
                  <Button component={Link} href="/#catalogo" endIcon={<ArrowForwardRounded />} sx={{ borderRadius: 2.5 }}>Explorar produtos</Button>
                </Box>}
              </Box>}

              {section === "favoritos" && <Box>
                <Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.035em" }}>Favoritos</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 3 }}>{favoritesProducts.length} {favoritesProducts.length === 1 ? "produto salvo" : "produtos salvos"} para ver depois.</Typography>
                {favoritesProducts.length ? <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" }, gap: { xs: 1.2, sm: 2 } }}>
                  {favoritesProducts.map((product) => <Paper key={product.id} variant="outlined" sx={{ overflow: "hidden", borderRadius: { xs: 2.25, sm: 2.5 }, minWidth: 0 }}>
                    <Link href={`/produto/${product.id}`} style={{ color: "inherit", textDecoration: "none", display: "block", padding: 8 }}>{product.imagens?.[0] ? <Box component="img" src={urlImagemProduto(product.imagens[0])} alt={product.nome} sx={{ display: "block", width: "100%", aspectRatio: "1 / 1", objectFit: "cover", borderRadius: 2 }} /> : <ProductArt kind={product.kind} variant="card" />}<Typography variant="body2" sx={{ px: .4, pt: 1, minHeight: 42, overflowWrap: "anywhere", fontWeight: 750 }}>{product.nome}</Typography><Typography variant="subtitle2" color="primary.main" sx={{ px: .4, pb: .5, fontWeight: 800 }}>R$ {(product.precoDesconto ?? product.preco).toFixed(2).replace(".", ",")}</Typography></Link>
                    <Button fullWidth size="small" color="inherit" onClick={() => removeFavorite(product.id)} sx={{ borderTop: 1, borderColor: "divider", borderRadius: 0 }}>Remover</Button>
                  </Paper>)}
                </Box> : <Box sx={{ py: 6, px: { xs: 1.5, sm: 2 }, textAlign: "center", border: 1, borderColor: "divider", borderStyle: "dashed", borderRadius: 2.75 }}><FavoriteBorderRounded sx={{ fontSize: 40, color: "primary.main", mb: 1 }} /><Typography variant="h6" sx={{ fontWeight: 800 }}>Sua lista está vazia</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 1.5 }}>Toque no coração de um produto para guardá-lo aqui.</Typography><Button component={Link} href="/#catalogo">Ver produtos</Button></Box>}
              </Box>}

              {section === "avaliacoes" && <Box>
                <Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.035em" }}>Minhas avaliações</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 3 }}>Opiniões que você compartilhou sobre os produtos.</Typography>
                {reviews.length ? <Stack divider={<Divider flexItem />}>
                  {reviews.map((review, index) => {
                    const product = catalogo.find((item) => item.id === review.productId);
                    if (!product) return null;
                    return <Stack key={`${review.productId}-${index}`} direction="row" spacing={{ xs: 1.2, sm: 2 }} sx={{ py: 2, alignItems: "flex-start", minWidth: 0 }}>
                      <Box sx={{ width: { xs: 72, sm: 110 }, flexShrink: 0 }}><ProductArt kind={product.kind} variant="mini" /></Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}><Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}><Typography variant="subtitle2" sx={{ minWidth: 0, fontWeight: 800, overflowWrap: "anywhere" }}>{product.nome}</Typography><Typography variant="caption" color="text.secondary">{review.date}</Typography></Stack><Rating value={review.rating} readOnly size="small" sx={{ my: .7 }} /><Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, overflowWrap: "anywhere" }}>{review.comment}</Typography></Box>
                    </Stack>;
                  })}
                </Stack> : <Box sx={{ py: 6, px: { xs: 1.5, sm: 2 }, textAlign: "center", border: 1, borderColor: "divider", borderStyle: "dashed", borderRadius: 2.75 }}><RateReviewOutlined sx={{ fontSize: 40, color: "primary.main", mb: 1 }} /><Typography variant="h6" sx={{ fontWeight: 800 }}>Você ainda não avaliou produtos</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Suas avaliações ficam reunidas nesta área.</Typography></Box>}
              </Box>}
            </Paper>
          </Box>
        ) : <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 5 }, borderRadius: 2.75, textAlign: "center", maxWidth: 650, mx: "auto", my: { xs: 5, sm: 9 } }}>
          <Avatar sx={{ width: 58, height: 58, mx: "auto", mb: 1.5, bgcolor: "secondary.main", color: "primary.main" }}><AccountCircleOutlined /></Avatar>
          <Typography variant="h5" sx={{ fontWeight: 820 }}>Entre na sua conta LayerUp</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: .8, mb: 2.5 }}>Acesse seus dados, compras, favoritos e avaliações em um só lugar.</Typography>
          <Button variant="contained" onClick={() => setAuthOpen(true)} sx={{ borderRadius: 2.5, minHeight: 44, px: 3 }}>Entrar ou criar conta</Button>
        </Paper>}
      </Container>
      <MarketplaceFooter />
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} description="Entre ou crie sua conta para acessar sua área pessoal." />
    </Box>
  );
}
