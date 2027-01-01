"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AppsRounded from "@mui/icons-material/AppsRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import ChatBubbleOutlineRounded from "@mui/icons-material/ChatBubbleOutlineRounded";
import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import FavoriteBorderRounded from "@mui/icons-material/FavoriteBorderRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import MenuRounded from "@mui/icons-material/MenuRounded";
import ManageAccountsOutlined from "@mui/icons-material/ManageAccountsOutlined";
import NotificationsNoneRounded from "@mui/icons-material/NotificationsNoneRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import Box from "@mui/material/Box";
import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";
import Button from "@mui/material/Button";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import MenuList from "@mui/material/MenuList";
import OutlinedInput from "@mui/material/OutlinedInput";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useThemeMode } from "@/components/theme/theme-mode-provider";
import { useToast } from "@/components/ui/toast-provider";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { produtos, type Product } from "@/lib/products";
import { mapearProdutoBanco, type ProdutoBanco } from "@/lib/catalog";
import { urlImagemProduto } from "@/lib/product-images";
import AuthDialog from "./auth-dialog";
import { useCart } from "./cart-provider";

type MarketplaceHeaderProps = {
  busca: string;
  onBuscaChange: (value: string) => void;
  catalogo?: Product[];
  buscaLocal?: boolean;
  onBuscaEnviar?: (value: string) => void;
};

const categoriasMenu = {
  Acessórios: ["Chaveiros", "Suportes", "Peças funcionais", "Encomendas personalizadas"],
  Colecionáveis: ["Action figures", "Peças articuladas", "Encomendas personalizadas"],
  Personalizados: ["Luminárias com nome", "Peças sob medida", "Encomendas personalizadas"],
  Natal: ["Kits natalinos", "Enfeites sazonais", "Encomendas personalizadas"],
  Halloween: ["Chaveiros temáticos", "Miniaturas assustadoras", "Encomendas personalizadas"],
  "Dia dos Namorados": ["Presentes para casais", "Chaveiros personalizados", "Encomendas personalizadas"],
  "Dia das Mães": ["Lembranças personalizadas", "Presentes afetivos", "Encomendas personalizadas"],
  "Dia dos Pais": ["Presentes personalizados", "Acessórios úteis", "Encomendas personalizadas"],
  Páscoa: ["Miniaturas temáticas", "Lembranças de Páscoa", "Encomendas personalizadas"],
  Aniversário: ["Lembrancinhas", "Topo de bolo", "Encomendas personalizadas"],
  Formatura: ["Lembranças de formatura", "Miniaturas personalizadas", "Encomendas personalizadas"],
};

const moeda = (valor: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
const normalizar = (value: string) => value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export default function MarketplaceHeader({ busca, onBuscaChange, catalogo, buscaLocal = false, onBuscaEnviar }: MarketplaceHeaderProps) {
  const router = useRouter();
  const { mode, toggleMode } = useThemeMode();
  const { itemCount } = useCart();
  const { showToast } = useToast();
  const [categoryAnchor, setCategoryAnchor] = useState<HTMLElement | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof categoriasMenu>("Acessórios");
  const [authOpen, setAuthOpen] = useState(false);
  const [nomeUsuario, setNomeUsuario] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [conversationCount, setConversationCount] = useState(0);
  const [fotoUsuario, setFotoUsuario] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSeller, setIsSeller] = useState(false);
  const [userMenuAnchor, setUserMenuAnchor] = useState<HTMLElement | null>(null);
  const userMenuPaper = useRef<HTMLDivElement | null>(null);
  const userMenuCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [fallbackCatalog, setFallbackCatalog] = useState<Product[]>(produtos);
  const [searchOpen, setSearchOpen] = useState(false);
  const categoryMenuOpen = Boolean(categoryAnchor);
  const searchCatalog = catalogo ?? fallbackCatalog;
  const suggestions = useMemo(() => {
    const query = normalizar(busca);
    if (!query) return [];
    return searchCatalog.filter((product) => normalizar(`${product.nome} ${product.categoria} ${product.descricao} ${product.tag ?? ""}`).includes(query)).slice(0, 5);
  }, [busca, searchCatalog]);

  const abrirResultados = (query = busca) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    if (buscaLocal) {
      onBuscaEnviar?.(trimmed);
      return;
    }
    router.push(`/busca?q=${encodeURIComponent(trimmed)}`);
  };

  const selecionarSugestao = (nome: string) => {
    if (!buscaLocal) {
      setSearchOpen(false);
      return;
    }
    onBuscaChange(nome);
    onBuscaEnviar?.(nome);
    setSearchOpen(false);
  };

  const closeCategoryMenu = () => setCategoryAnchor(null);

  useEffect(() => {
    const requestAuthentication = () => setAuthOpen(true);
    window.addEventListener("layerup:auth-required", requestAuthentication);
    return () => window.removeEventListener("layerup:auth-required", requestAuthentication);
  }, []);

  useEffect(() => {
    if (!userMenuAnchor) return;
    const closeOnOutsidePointer = (event: globalThis.PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (userMenuAnchor.contains(target) || userMenuPaper.current?.contains(target)) return;
      if (userMenuCloseTimer.current) clearTimeout(userMenuCloseTimer.current);
      userMenuCloseTimer.current = null;
      setUserMenuAnchor(null);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer, true);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer, true);
  }, [userMenuAnchor]);

  useEffect(() => () => {
    if (userMenuCloseTimer.current) clearTimeout(userMenuCloseTimer.current);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    let profileRequest = 0;
    let currentUser: { id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> } | null = null;
    const definirUsuario = (user: { id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> } | null) => {
      currentUser = user;
      setCurrentUserId(user?.id ?? null);
      const request = ++profileRequest;
      setIsAdmin(user?.app_metadata?.tipo_perfil === "admin");
      setIsSeller(user?.app_metadata?.tipo_perfil === "vendedor");
      const metadataName = user?.user_metadata?.nome ?? user?.user_metadata?.full_name ?? user?.user_metadata?.name;
      const userName = typeof metadataName === "string" ? metadataName : user?.email?.split("@")[0];
      setNomeUsuario(userName?.split(" ")[0] ?? null);
      if (!user) {
        setFotoUsuario("");
        return;
      }
      void (async () => {
        const { data: profile } = await supabase.from("perfis").select("nome,foto_perfil").eq("id", user.id).maybeSingle();
        if (!active || request !== profileRequest) return;
        if (profile?.nome.trim()) setNomeUsuario(profile.nome.trim().split(" ")[0]);
        if (!profile?.foto_perfil) {
          setFotoUsuario("");
          return;
        }
        const { data: signed } = await supabase.storage.from("fotos-perfil").createSignedUrl(profile.foto_perfil, 60 * 60);
        if (active && request === profileRequest) setFotoUsuario(signed?.signedUrl ?? "");
      })();
    };

    void supabase.auth.getUser().then(({ data }) => definirUsuario(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => definirUsuario(session?.user ?? null), 0);
    });
    const refreshProfile = () => { if (currentUser) definirUsuario(currentUser); };
    window.addEventListener("layerup:profile-updated", refreshProfile);
    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener("layerup:profile-updated", refreshProfile);
    };
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !currentUserId) {
      setUnreadNotifications(0);
      return;
    }
    let active = true;
    const atualizarContagem = async () => {
      const { count } = await supabase.from("notificacoes").select("id", { count: "exact", head: true }).eq("usuario_id", currentUserId).is("lida_em", null);
      if (active) setUnreadNotifications(count ?? 0);
    };
    void atualizarContagem();
    const interval = window.setInterval(() => void atualizarContagem(), 30000);
    return () => { active = false; window.clearInterval(interval); };
  }, [currentUserId]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !currentUserId) {
      setConversationCount(0);
      return;
    }
    let active = true;
    const updateCount = async () => {
      const { count } = await supabase.from("encomendas_personalizadas").select("id", { count: "exact", head: true }).or(`comprador_id.eq.${currentUserId},vendedor_id.eq.${currentUserId}`);
      if (active) setConversationCount(count ?? 0);
    };
    void updateCount();
    const interval = window.setInterval(() => void updateCount(), 30000);
    return () => { active = false; window.clearInterval(interval); };
  }, [currentUserId]);

  const abrirMenuUsuario = (anchor: HTMLElement) => {
    if (userMenuCloseTimer.current) clearTimeout(userMenuCloseTimer.current);
    userMenuCloseTimer.current = null;
    setUserMenuAnchor(anchor);
  };

  const cancelarFechamentoMenuUsuario = () => {
    if (userMenuCloseTimer.current) clearTimeout(userMenuCloseTimer.current);
    userMenuCloseTimer.current = null;
  };

  const agendarFechamentoMenuUsuario = () => {
    cancelarFechamentoMenuUsuario();
    userMenuCloseTimer.current = setTimeout(() => {
      userMenuCloseTimer.current = null;
      setUserMenuAnchor(null);
    }, 500);
  };

  const estaEmTelaMovel = () => typeof window !== "undefined" && window.matchMedia("(max-width:599.95px)").matches;

  const sairDaConta = async () => {
    setUserMenuAnchor(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase?.auth.signOut() ?? { error: new Error("Não foi possível conectar ao Supabase.") };
    if (error) showToast("error", `Não foi possível encerrar a sessão: ${error.message}`);
    else showToast("success", "Você saiu da sua conta.");
    router.replace("/");
    router.refresh();
  };

  useEffect(() => {
    if (catalogo) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;
    void supabase.rpc("layerup_listar_produtos_visiveis", { p_produto_id: null }).then(({ data }) => {
      if (active && data) setFallbackCatalog((data as ProdutoBanco[]).map(mapearProdutoBanco));
    });
    return () => { active = false; };
  }, [catalogo]);

  return (
    <Box component="header" sx={{ position: "sticky", top: 0, zIndex: 10, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider", boxShadow: "0 3px 16px rgba(42,30,64,.035)" }}>
      <Box sx={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) auto auto", alignItems: "center", width: "100%", px: { xs: 1.1, sm: 3, md: 4, lg: 5, xl: 7 }, minHeight: { xs: 58, sm: 76 }, rowGap: { xs: .7, sm: 0 }, pb: { xs: 1, sm: 0 }, columnGap: { xs: .3, sm: 1.5, md: 2 } }}>
        <IconButton aria-label="Abrir menu" onClick={() => setMobileMenuOpen(true)} sx={{ display: { xs: "inline-flex", sm: "none" }, gridColumn: 1, gridRow: 1, width: 38, height: 38, color: "text.primary" }}><MenuRounded /></IconButton>
        <Link href="/" style={{ display: "flex", textDecoration: "none", color: "inherit", flexShrink: 0 }}>
          <Stack direction="row" spacing={1.1} sx={{ alignItems: "center" }}>
            <Box sx={{ position: "relative", width: { xs: 90, sm: 124 }, height: { xs: 27, sm: 34 }, borderRadius: 1.5, overflow: "hidden", flexShrink: 0 }}>
              <Box component="img" src={mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"} alt="LayerUp — início" sx={{ position: "absolute", width: { xs: 100, sm: 136 }, maxWidth: "none", height: "auto", left: { xs: -4, sm: -6 }, top: { xs: -4.2, sm: -5.8 }, mixBlendMode: mode === "light" ? "multiply" : "normal" }} />
            </Box>
          </Stack>
        </Link>

        <ClickAwayListener onClickAway={() => setSearchOpen(false)}>
          <Box sx={{ position: "relative", gridColumn: { xs: "1 / -1", sm: 2 }, gridRow: { xs: 2, sm: 1 }, width: "100%", minWidth: 0, maxWidth: { sm: 500, lg: 650 }, justifySelf: "center" }}>
            <OutlinedInput
              value={busca}
              onChange={(event) => { onBuscaChange(event.target.value); setSearchOpen(true); }}
              onFocus={() => { if (busca.trim()) setSearchOpen(true); }}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); abrirResultados(); } if (event.key === "Escape") setSearchOpen(false); }}
              placeholder="Buscar produtos e peças personalizadas"
              size="small"
              startAdornment={<InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment>}
              endAdornment={<InputAdornment position="end">{busca && <IconButton size="small" aria-label="Limpar busca" onClick={() => { onBuscaChange(""); setSearchOpen(false); }}><CloseRounded fontSize="small" /></IconButton>}<IconButton size="small" aria-label="Ver resultados da busca" onClick={() => abrirResultados()}><SearchRounded fontSize="small" /></IconButton></InputAdornment>}
              sx={{ width: "100%", minWidth: 0, borderRadius: 2.5, bgcolor: "background.default", "& fieldset": { borderColor: "divider" }, "& input": { py: { xs: .8, sm: 1.25 }, fontSize: { xs: ".78rem", sm: ".9rem" } }, "& .MuiInputAdornment-root .MuiIconButton-root": { width: 32, height: 32 }, "&:hover fieldset": { borderColor: "primary.main" } }}
              slotProps={{ input: { "aria-label": "Buscar produtos", "aria-expanded": searchOpen && Boolean(busca.trim()), "aria-controls": "layerup-search-suggestions", role: "combobox", autoComplete: "off" } }}
            />
            {searchOpen && Boolean(busca.trim()) && <Paper id="layerup-search-suggestions" role="listbox" elevation={8} sx={{ position: "absolute", zIndex: 20, top: "calc(100% + 8px)", left: 0, right: 0, overflow: "hidden", border: 1, borderColor: "divider", borderRadius: "16px", boxShadow: "0 18px 45px rgba(30,20,45,.18)" }}>
              {suggestions.length ? <Stack sx={{ py: .6 }}>
                {suggestions.map((product) => <Button key={product.id} {...(!buscaLocal ? { component: Link, href: `/produto/${product.id}` } : {})} role="option" aria-selected="false" onClick={() => selecionarSugestao(product.nome)} color="inherit" sx={{ justifyContent: "flex-start", textAlign: "left", px: 1.2, py: .8, gap: 1.2, borderRadius: 0, minHeight: 66 }}>
                  {product.imagens?.[0] ? <Box component="img" src={urlImagemProduto(product.imagens[0])} alt="" sx={{ width: 48, height: 48, borderRadius: "10px", objectFit: "cover", flexShrink: 0 }} /> : <Box sx={{ width: 48, height: 48, borderRadius: "10px", display: "grid", placeItems: "center", flexShrink: 0, bgcolor: "action.hover", color: "primary.main" }}><SearchRounded fontSize="small" /></Box>}
                  <Box sx={{ minWidth: 0, flex: 1 }}><Typography variant="body2" noWrap sx={{ fontWeight: 750 }}>{product.nome}</Typography><Typography variant="caption" color="text.secondary" noWrap>{product.categoria}</Typography></Box>
                  <Typography variant="body2" sx={{ fontWeight: 750, flexShrink: 0 }}>{moeda(product.precoDesconto ?? product.preco)}</Typography>
                </Button>)}
                <Button onClick={() => abrirResultados()} endIcon={<SearchRounded />} sx={{ mx: 1, mt: .4, borderRadius: "10px", justifyContent: "space-between" }}>{buscaLocal ? `Filtrar produtos por “${busca.trim()}”` : `Ver todos os resultados para “${busca.trim()}”`}</Button>
              </Stack> : <Box sx={{ p: 2 }}><Typography variant="body2" color="text.secondary">Nenhum produto encontrado.</Typography><Button onClick={() => abrirResultados()} sx={{ mt: .5, px: 0 }}>{buscaLocal ? "Filtrar catálogo" : "Abrir busca completa"}</Button></Box>}
            </Paper>}
          </Box>
        </ClickAwayListener>

        <Stack direction="row" spacing={{ xs: 0, sm: .5, md: 1 }} sx={{ gridColumn: 3, gridRow: 1, flexShrink: 0, alignItems: "center" }}>
          <IconButton aria-label={mode === "light" ? "Ativar modo escuro" : "Ativar modo claro"} onClick={toggleMode} sx={{ color: "text.primary", width: { xs: 34, sm: 40 }, height: { xs: 34, sm: 40 } }}>
            {mode === "light" ? <DarkModeRounded fontSize="small" /> : <LightModeRounded fontSize="small" />}
          </IconButton>
          {nomeUsuario && <IconButton component={Link} href="/notificacoes" aria-label={unreadNotifications ? `${unreadNotifications} notificações não lidas` : "Notificações"} sx={{ color: "text.primary", width: { xs: 34, sm: 40 }, height: { xs: 34, sm: 40 } }}><Badge badgeContent={unreadNotifications} color="error" max={99}><NotificationsNoneRounded fontSize="small" /></Badge></IconButton>}
          {nomeUsuario && <IconButton component={Link} href="/conversas" aria-label={conversationCount ? `${conversationCount} conversas` : "Conversas"} sx={{ color: "text.primary", width: { xs: 34, sm: 40 }, height: { xs: 34, sm: 40 } }}><Badge badgeContent={conversationCount} color="error" max={99}><ChatBubbleOutlineRounded fontSize="small" /></Badge></IconButton>}
          <IconButton component={Link} href="/carrinho" aria-label={`Carrinho com ${itemCount} itens`} sx={{ color: "text.primary", width: { xs: 34, sm: 40 }, height: { xs: 34, sm: 40 } }}>
            <Badge badgeContent={itemCount} color="primary"><ShoppingBagOutlined fontSize="small" /></Badge>
          </IconButton>
        </Stack>
        <Button color="inherit" aria-haspopup={nomeUsuario && !estaEmTelaMovel() ? "menu" : undefined} aria-expanded={!estaEmTelaMovel() && Boolean(userMenuAnchor)} onPointerEnter={(event) => { if (nomeUsuario && event.pointerType === "mouse" && !estaEmTelaMovel()) abrirMenuUsuario(event.currentTarget); }} onPointerLeave={() => { if (!estaEmTelaMovel()) agendarFechamentoMenuUsuario(); }} onFocus={(event) => { if (nomeUsuario && !estaEmTelaMovel()) abrirMenuUsuario(event.currentTarget); }} onClick={(event) => { if (!nomeUsuario) setAuthOpen(true); else if (estaEmTelaMovel()) { cancelarFechamentoMenuUsuario(); setUserMenuAnchor(null); router.push("/minha-conta"); } else if (userMenuAnchor) { cancelarFechamentoMenuUsuario(); setUserMenuAnchor(null); } else abrirMenuUsuario(event.currentTarget); }} sx={{ gridColumn: 4, gridRow: 1, px: { xs: 0, md: 1 }, minWidth: { xs: 34, md: 190 }, justifySelf: "end", justifyContent: "flex-start", textAlign: "left", display: "flex", gap: 1 }}>
          <Avatar src={fotoUsuario || undefined} alt={nomeUsuario ? `Foto de ${nomeUsuario}` : "Conta LayerUp"} sx={{ width: 34, height: 34, bgcolor: "secondary.main", color: "primary.main", fontSize: 13, fontWeight: 800, flexShrink: 0 }}>{nomeUsuario?.slice(0, 1).toUpperCase() ?? "L"}</Avatar>
          <Box sx={{ display: { xs: "none", md: "block" }, lineHeight: 1.15 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>Olá, {nomeUsuario ?? "visitante"}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 750 }}>{nomeUsuario ? "Minha conta" : "Entre ou cadastre-se"}</Typography>
          </Box>
        </Button>
      </Box>

      <Popper
        open={Boolean(userMenuAnchor)}
        anchorEl={userMenuAnchor}
        placement="bottom-end"
        sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      >
        <ClickAwayListener onClickAway={() => setUserMenuAnchor(null)}>
          <Paper ref={userMenuPaper} onPointerEnter={cancelarFechamentoMenuUsuario} onPointerLeave={agendarFechamentoMenuUsuario} sx={{ width: 230, mt: .5, border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden", boxShadow: "0 16px 42px rgba(37,25,58,.18)" }}>
            <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: "divider" }}>
              <Typography variant="body2" sx={{ fontWeight: 800 }}>{nomeUsuario}</Typography>
              <Typography variant="caption" color="text.secondary">{isAdmin ? "Administrador" : isSeller ? "Vendedor" : "Minha conta LayerUp"}</Typography>
            </Box>
            <MenuList dense sx={{ p: .7 }}>
              <MenuItem component={Link} href="/minha-conta" onClick={() => setUserMenuAnchor(null)} sx={{ minHeight: 42, borderRadius: 1.5, gap: 1.1 }}>
                <ManageAccountsOutlined fontSize="small" /> Meu perfil
              </MenuItem>
              <MenuItem component={Link} href="/minhas-compras" onClick={() => setUserMenuAnchor(null)} sx={{ minHeight: 42, borderRadius: 1.5, gap: 1.1 }}>
                <Inventory2Outlined fontSize="small" /> Minhas compras
              </MenuItem>
              <MenuItem component={Link} href="/favoritos" onClick={() => setUserMenuAnchor(null)} sx={{ minHeight: 42, borderRadius: 1.5, gap: 1.1 }}>
                <FavoriteBorderRounded fontSize="small" /> Favoritos
              </MenuItem>
              <MenuItem component={Link} href="/notificacoes" onClick={() => setUserMenuAnchor(null)} sx={{ minHeight: 42, borderRadius: 1.5, gap: 1.1 }}>
                <Badge badgeContent={unreadNotifications} color="error" max={99}><NotificationsNoneRounded fontSize="small" /></Badge> Notificações
              </MenuItem>
              {(isSeller || isAdmin) && <MenuItem component={Link} href="/painel-vendedor" onClick={() => setUserMenuAnchor(null)} sx={{ minHeight: 42, borderRadius: 1.5, gap: 1.1 }}>
                <StorefrontOutlined fontSize="small" /> Painel do vendedor
              </MenuItem>}
              <MenuItem onClick={() => void sairDaConta()} sx={{ minHeight: 42, borderRadius: 1.5, gap: 1.1, color: "error.main" }}>
                <LogoutRounded fontSize="small" /> Sair
              </MenuItem>
            </MenuList>
          </Paper>
        </ClickAwayListener>
      </Popper>

      <Box sx={{ display: { xs: "none", sm: "block" }, borderTop: 1, borderColor: "divider", bgcolor: "background.paper" }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", minHeight: { xs: 44, sm: 48 }, width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, gap: 2 }}>
          <Box component="nav" aria-label="Navegação principal" sx={{ display: "flex", flexDirection: "row", alignItems: "center", gap: { xs: .4, sm: 1.2, md: 2 }, minWidth: 0, overflowX: "auto", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
            <Button onClick={(event) => setCategoryAnchor(categoryMenuOpen ? null : event.currentTarget)} aria-haspopup="true" aria-expanded={categoryMenuOpen} size="small" color="inherit" startIcon={<AppsRounded fontSize="small" />} endIcon={<ExpandMoreRounded fontSize="small" sx={{ transition: "transform .18s", transform: categoryMenuOpen ? "rotate(180deg)" : "none" }} />} sx={{ flexShrink: 0, fontWeight: 750, px: { xs: .7, sm: 1.2 }, color: categoryMenuOpen ? "primary.main" : "text.primary" }}>Categorias</Button>
            <Button component={Link} href="/busca?q=" size="small" color="inherit" sx={{ flexShrink: 0, px: { xs: .7, sm: 1.2 } }}>Produtos</Button>
            {isAdmin && <Button component={Link} href="/admin" size="small" color="primary" sx={{ flexShrink: 0, px: { xs: .7, sm: 1.2 }, fontWeight: 800 }}>Admin</Button>}
            <Button component={Link} href="/ofertas" size="small" color="inherit" sx={{ flexShrink: 0, px: { xs: .7, sm: 1.2 } }}>Ofertas</Button>
            <Button component={Link} href="/personalizados" size="small" color="inherit" sx={{ flexShrink: 0, px: { xs: .7, sm: 1.2 } }}>Personalizados</Button>
          </Box>
          <Stack direction="row" spacing={.7} sx={{ display: { xs: "none", lg: "flex" }, justifySelf: "end", flexShrink: 0, color: "text.secondary", whiteSpace: "nowrap", alignItems: "center" }}>
            <LocalShippingOutlined sx={{ fontSize: 17, color: "primary.main" }} />
            <Typography variant="caption" noWrap sx={{ fontWeight: 600, flexShrink: 0 }}>Retirada ou entrega a combinar</Typography>
          </Stack>
        </Box>
      </Box>

      <Popover
        open={categoryMenuOpen}
        anchorEl={categoryAnchor}
        onClose={closeCategoryMenu}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        slotProps={{ paper: { sx: { mt: 1, width: { xs: "calc(100vw - 24px)", sm: 620 }, maxWidth: "calc(100vw - 24px)", overflow: "hidden", borderRadius: 3, border: 1, borderColor: "divider", boxShadow: "0 18px 50px rgba(37,25,58,.18)" } } }}
      >
        <Box sx={{ px: 2.2, py: 1.8, borderBottom: 1, borderColor: "divider" }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Explore por categoria</Typography>
          <Typography variant="caption" color="text.secondary">Encontre uma peça para sua casa ou rotina</Typography>
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(130px, .85fr) minmax(0, 1fr)", sm: "210px minmax(0, 1fr)" }, minHeight: { xs: 250, sm: 290 } }}>
          <MenuList dense sx={{ py: 1, bgcolor: "action.hover", borderRight: 1, borderColor: "divider" }}>
            {(Object.keys(categoriasMenu) as Array<keyof typeof categoriasMenu>).map((category) => (
              <MenuItem key={category} selected={selectedCategory === category} onClick={() => setSelectedCategory(category)} sx={{ mx: .8, my: .2, borderRadius: 2, minHeight: 42, fontSize: { xs: ".78rem", sm: ".88rem" }, fontWeight: selectedCategory === category ? 750 : 550, color: selectedCategory === category ? "primary.main" : "text.primary", "&.Mui-selected": { bgcolor: "background.paper" }, "&.Mui-selected:hover": { bgcolor: "background.paper" } }}>
                {category}
                <ChevronRightRounded sx={{ ml: "auto", fontSize: 18, opacity: selectedCategory === category ? 1 : .35 }} />
              </MenuItem>
            ))}
          </MenuList>
          <Box sx={{ p: { xs: 1.5, sm: 2.5 } }}>
            <Typography variant="subtitle2" sx={{ mb: 1.2 , fontWeight: 800}}>{selectedCategory}</Typography>
            <Stack spacing={.4}>
              {categoriasMenu[selectedCategory].map((subcategory) => (
                <Button key={subcategory} component={Link} href={subcategory === "Encomendas personalizadas" ? "/personalizados" : selectedCategory === "Personalizados" ? "/personalizados" : "/busca?q=" + encodeURIComponent(subcategory)} onClick={closeCategoryMenu} color="inherit" endIcon={<ChevronRightRounded />} sx={{ justifyContent: "space-between", textAlign: "left", px: 1.2, minHeight: 40, borderRadius: 2, fontSize: { xs: ".76rem", sm: ".86rem" }, "&:hover": { color: "primary.main", bgcolor: "action.hover" } }}>
                  {subcategory}
                </Button>
              ))}
            </Stack>
          </Box>
        </Box>
      </Popover>

      <Drawer
        anchor="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        slotProps={{ paper: { sx: { width: "min(86vw, 340px)", borderRadius: "0 20px 20px 0", bgcolor: "background.paper", backgroundImage: "none" } } }}
      >
        <Box component="nav" aria-label="Menu lateral" sx={{ display: "flex", flexDirection: "column", height: "100%", p: 2 }}>
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", pb: 1.5, borderBottom: 1, borderColor: "divider" }}>
            <Box component="img" src={mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"} alt="LayerUp" sx={{ width: 118, height: 34, objectFit: "contain", objectPosition: "left center", mixBlendMode: mode === "light" ? "multiply" : "normal" }} />
            <IconButton aria-label="Fechar menu" onClick={() => setMobileMenuOpen(false)}><CloseRounded /></IconButton>
          </Stack>

          <Button
            color="inherit"
            onClick={() => { setMobileMenuOpen(false); if (nomeUsuario) router.push("/minha-conta"); else setAuthOpen(true); }}
            sx={{ justifyContent: "flex-start", textAlign: "left", gap: 1.2, px: 1.2, py: 1.4, mt: 1.4, borderRadius: 2.5, bgcolor: "action.hover" }}
          >
            <Avatar src={fotoUsuario || undefined} sx={{ width: 40, height: 40, bgcolor: "secondary.main", color: "primary.main", fontWeight: 800 }}>{nomeUsuario?.slice(0, 1).toUpperCase() ?? "L"}</Avatar>
            <Box sx={{ minWidth: 0 }}><Typography variant="body2" sx={{ fontWeight: 800 }}>{nomeUsuario ? `Olá, ${nomeUsuario}` : "Entre ou cadastre-se"}</Typography><Typography variant="caption" color="text.secondary">{nomeUsuario ? "Acessar meu perfil" : "Sua conta LayerUp"}</Typography></Box>
          </Button>

          <Stack spacing={.4} sx={{ mt: 1.5 }}>
            <Button component={Link} href="/busca?q=" onClick={() => setMobileMenuOpen(false)} color="inherit" startIcon={<SearchRounded />} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2 }}>Todos os produtos</Button>
            <Button component={Link} href="/ofertas" onClick={() => setMobileMenuOpen(false)} color="inherit" startIcon={<StorefrontOutlined />} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2 }}>Ofertas</Button>
            <Button component={Link} href="/personalizados" onClick={() => setMobileMenuOpen(false)} color="inherit" startIcon={<AppsRounded />} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2 }}>Peças personalizadas</Button>
            {nomeUsuario && <Button component={Link} href="/minhas-compras" onClick={() => setMobileMenuOpen(false)} color="inherit" startIcon={<Inventory2Outlined />} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2 }}>Minhas compras</Button>}
            {nomeUsuario && <Button component={Link} href="/notificacoes" onClick={() => setMobileMenuOpen(false)} color="inherit" startIcon={<Badge badgeContent={unreadNotifications} color="error" max={99}><NotificationsNoneRounded fontSize="small" /></Badge>} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2 }}>Notificações</Button>}
            {nomeUsuario && <Button component={Link} href="/favoritos" onClick={() => setMobileMenuOpen(false)} color="inherit" startIcon={<FavoriteBorderRounded />} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2 }}>Favoritos</Button>}
            {isAdmin && <Button component={Link} href="/admin" onClick={() => setMobileMenuOpen(false)} color="primary" startIcon={<ManageAccountsOutlined />} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2, fontWeight: 750 }}>Administração</Button>}
            {(isSeller || isAdmin) && <Button component={Link} href="/painel-vendedor" onClick={() => setMobileMenuOpen(false)} color="primary" startIcon={<StorefrontOutlined />} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2, fontWeight: 750 }}>Painel do vendedor</Button>}
          </Stack>

          <Typography variant="overline" color="text.secondary" sx={{ mt: 2, mb: .5, px: 1.4, fontWeight: 800, letterSpacing: ".1em" }}>Categorias</Typography>
          <Box sx={{ minHeight: 0, flex: 1, overflowY: "auto", mx: -.5, px: .5 }}>
            <Stack spacing={.2}>
              {(Object.keys(categoriasMenu) as Array<keyof typeof categoriasMenu>).map((category) => <Button key={category} component={Link} href={category === "Personalizados" ? "/personalizados" : `/busca?q=${encodeURIComponent(category)}`} onClick={() => setMobileMenuOpen(false)} color="inherit" endIcon={<ChevronRightRounded />} sx={{ justifyContent: "space-between", minHeight: 42, px: 1.4, borderRadius: 2, fontSize: ".9rem" }}>{category}</Button>)}
            </Stack>
          </Box>

          <Button onClick={toggleMode} color="inherit" startIcon={mode === "light" ? <DarkModeRounded /> : <LightModeRounded />} sx={{ justifyContent: "flex-start", minHeight: 46, mt: 1, px: 1.4, borderTop: 1, borderColor: "divider", borderRadius: 0 }}>
            {mode === "light" ? "Ativar modo escuro" : "Ativar modo claro"}
          </Button>
          {nomeUsuario && <Button onClick={() => { setMobileMenuOpen(false); void sairDaConta(); }} color="error" startIcon={<LogoutRounded />} sx={{ justifyContent: "flex-start", minHeight: 46, px: 1.4, borderRadius: 2, fontWeight: 700 }}>
            Sair da conta
          </Button>}
        </Box>
      </Drawer>
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </Box>
  );
}
