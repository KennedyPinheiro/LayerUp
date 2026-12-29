"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppsRounded from "@mui/icons-material/AppsRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import SearchRounded from "@mui/icons-material/SearchRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import Box from "@mui/material/Box";
import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";
import Button from "@mui/material/Button";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import MenuList from "@mui/material/MenuList";
import OutlinedInput from "@mui/material/OutlinedInput";
import Paper from "@mui/material/Paper";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useThemeMode } from "@/components/theme/theme-mode-provider";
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

export default function MarketplaceHeader({ busca, onBuscaChange, catalogo }: MarketplaceHeaderProps) {
  const router = useRouter();
  const { mode, toggleMode } = useThemeMode();
  const { itemCount } = useCart();
  const [categoryAnchor, setCategoryAnchor] = useState<HTMLElement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof categoriasMenu>("Acessórios");
  const [authOpen, setAuthOpen] = useState(false);
  const [nomeUsuario, setNomeUsuario] = useState<string | null>(null);
  const [fotoUsuario, setFotoUsuario] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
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
    router.push(`/busca?q=${encodeURIComponent(trimmed)}`);
  };

  const closeCategoryMenu = () => setCategoryAnchor(null);

  useEffect(() => {
    const requestAuthentication = () => setAuthOpen(true);
    window.addEventListener("layerup:auth-required", requestAuthentication);
    return () => window.removeEventListener("layerup:auth-required", requestAuthentication);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    let profileRequest = 0;
    let currentUser: { id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> } | null = null;
    const definirUsuario = (user: { id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> } | null) => {
      currentUser = user;
      const request = ++profileRequest;
      setIsAdmin(user?.app_metadata?.tipo_perfil === "admin");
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
      <Box sx={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) auto auto", alignItems: "center", width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, minHeight: { xs: 66, sm: 76 }, columnGap: { xs: .5, sm: 1.5, md: 2 } }}>
        <Link href="/" style={{ display: "flex", textDecoration: "none", color: "inherit", flexShrink: 0 }}>
          <Stack direction="row" spacing={1.1} sx={{ alignItems: "center" }}>
            <Box sx={{ position: "relative", width: { xs: 108, sm: 124 }, height: { xs: 30, sm: 34 }, borderRadius: 1.5, overflow: "hidden", flexShrink: 0 }}>
              <Box component="img" src={mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"} alt="LayerUp — início" sx={{ position: "absolute", width: { xs: 119, sm: 136 }, maxWidth: "none", height: "auto", left: { xs: -5.5, sm: -6 }, top: { xs: -5.2, sm: -5.8 }, mixBlendMode: mode === "light" ? "multiply" : "normal" }} />
            </Box>
          </Stack>
        </Link>

        <ClickAwayListener onClickAway={() => setSearchOpen(false)}>
          <Box sx={{ position: "relative", width: "100%", minWidth: 0, maxWidth: { sm: 500, lg: 650 }, justifySelf: "center" }}>
            <OutlinedInput
              value={busca}
              onChange={(event) => { onBuscaChange(event.target.value); setSearchOpen(true); }}
              onFocus={() => { if (busca.trim()) setSearchOpen(true); }}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); abrirResultados(); } if (event.key === "Escape") setSearchOpen(false); }}
              placeholder="Buscar produtos e peças personalizadas"
              size="small"
              startAdornment={<InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment>}
              endAdornment={<InputAdornment position="end">{busca && <IconButton size="small" aria-label="Limpar busca" onClick={() => { onBuscaChange(""); setSearchOpen(false); }}><CloseRounded fontSize="small" /></IconButton>}<IconButton size="small" aria-label="Ver resultados da busca" onClick={() => abrirResultados()}><SearchRounded fontSize="small" /></IconButton></InputAdornment>}
              sx={{ width: "100%", minWidth: 0, borderRadius: 2.5, bgcolor: "background.default", "& fieldset": { borderColor: "divider" }, "& input": { py: { xs: 1.05, sm: 1.25 }, fontSize: { xs: ".78rem", sm: ".9rem" } }, "&:hover fieldset": { borderColor: "primary.main" } }}
              slotProps={{ input: { "aria-label": "Buscar produtos", "aria-expanded": searchOpen && Boolean(busca.trim()), "aria-controls": "layerup-search-suggestions", role: "combobox", autoComplete: "off" } }}
            />
            {searchOpen && Boolean(busca.trim()) && <Paper id="layerup-search-suggestions" role="listbox" elevation={8} sx={{ position: "absolute", zIndex: 20, top: "calc(100% + 8px)", left: 0, right: 0, overflow: "hidden", border: 1, borderColor: "divider", borderRadius: "16px", boxShadow: "0 18px 45px rgba(30,20,45,.18)" }}>
              {suggestions.length ? <Stack sx={{ py: .6 }}>
                {suggestions.map((product) => <Button key={product.id} component={Link} href={`/produto/${product.id}`} role="option" aria-selected="false" onClick={() => setSearchOpen(false)} color="inherit" sx={{ justifyContent: "flex-start", textAlign: "left", px: 1.2, py: .8, gap: 1.2, borderRadius: 0, minHeight: 66 }}>
                  {product.imagens?.[0] ? <Box component="img" src={urlImagemProduto(product.imagens[0])} alt="" sx={{ width: 48, height: 48, borderRadius: "10px", objectFit: "cover", flexShrink: 0 }} /> : <Box sx={{ width: 48, height: 48, borderRadius: "10px", display: "grid", placeItems: "center", flexShrink: 0, bgcolor: "action.hover", color: "primary.main" }}><SearchRounded fontSize="small" /></Box>}
                  <Box sx={{ minWidth: 0, flex: 1 }}><Typography variant="body2" noWrap sx={{ fontWeight: 750 }}>{product.nome}</Typography><Typography variant="caption" color="text.secondary" noWrap>{product.categoria}</Typography></Box>
                  <Typography variant="body2" sx={{ fontWeight: 750, flexShrink: 0 }}>{moeda(product.precoDesconto ?? product.preco)}</Typography>
                </Button>)}
                <Button onClick={() => abrirResultados()} endIcon={<SearchRounded />} sx={{ mx: 1, mt: .4, borderRadius: "10px", justifyContent: "space-between" }}>Ver todos os resultados para “{busca.trim()}”</Button>
              </Stack> : <Box sx={{ p: 2 }}><Typography variant="body2" color="text.secondary">Nenhum produto encontrado.</Typography><Button onClick={() => abrirResultados()} sx={{ mt: .5, px: 0 }}>Abrir busca completa</Button></Box>}
            </Paper>}
          </Box>
        </ClickAwayListener>

        <Stack direction="row" spacing={{ xs: 0, sm: .5, md: 1 }} sx={{ gridColumn: 3, flexShrink: 0, alignItems: "center" }}>
          <IconButton aria-label={mode === "light" ? "Ativar modo escuro" : "Ativar modo claro"} onClick={toggleMode} sx={{ color: "text.primary", width: 40, height: 40 }}>
            {mode === "light" ? <DarkModeRounded fontSize="small" /> : <LightModeRounded fontSize="small" />}
          </IconButton>
          <IconButton component={Link} href="/carrinho" aria-label={`Carrinho com ${itemCount} itens`} sx={{ color: "text.primary", width: 40, height: 40 }}>
            <Badge badgeContent={itemCount} color="primary"><ShoppingBagOutlined fontSize="small" /></Badge>
          </IconButton>
        </Stack>
        <Button component={Link} href={nomeUsuario ? "/minha-conta" : "#entrar"} color="inherit" onClick={(event) => { if (!nomeUsuario) { event.preventDefault(); setAuthOpen(true); } }} sx={{ gridColumn: 4, px: { xs: 0, md: 1 }, minWidth: { xs: 34, md: 190 }, justifySelf: "end", justifyContent: "flex-start", textAlign: "left", display: "flex", gap: 1 }}>
          <Avatar src={fotoUsuario || undefined} alt={nomeUsuario ? `Foto de ${nomeUsuario}` : "Conta LayerUp"} sx={{ width: 34, height: 34, bgcolor: "secondary.main", color: "primary.main", fontSize: 13, fontWeight: 800, flexShrink: 0 }}>{nomeUsuario?.slice(0, 1).toUpperCase() ?? "L"}</Avatar>
          <Box sx={{ display: { xs: "none", md: "block" }, lineHeight: 1.15 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>Olá, {nomeUsuario ?? "visitante"}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 750 }}>{nomeUsuario ? "Minha conta" : "Entre ou cadastre-se"}</Typography>
          </Box>
        </Button>
      </Box>

      <Box sx={{ borderTop: 1, borderColor: "divider", bgcolor: "background.paper" }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", minHeight: { xs: 44, sm: 48 }, width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, gap: 2 }}>
          <Box component="nav" aria-label="Navegação principal" sx={{ display: "flex", flexDirection: "row", alignItems: "center", gap: { xs: .4, sm: 1.2, md: 2 }, minWidth: 0, overflowX: "auto", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
            <Button onClick={(event) => setCategoryAnchor(categoryMenuOpen ? null : event.currentTarget)} aria-haspopup="true" aria-expanded={categoryMenuOpen} size="small" color="inherit" startIcon={<AppsRounded fontSize="small" />} endIcon={<ExpandMoreRounded fontSize="small" sx={{ transition: "transform .18s", transform: categoryMenuOpen ? "rotate(180deg)" : "none" }} />} sx={{ flexShrink: 0, fontWeight: 750, px: { xs: .7, sm: 1.2 }, color: categoryMenuOpen ? "primary.main" : "text.primary" }}>Categorias</Button>
            <Button component={Link} href="/#catalogo" size="small" color="inherit" sx={{ flexShrink: 0, px: { xs: .7, sm: 1.2 } }}>Produtos</Button>
            {isAdmin && <Button component={Link} href="/admin" size="small" color="primary" sx={{ flexShrink: 0, px: { xs: .7, sm: 1.2 }, fontWeight: 800 }}>Admin</Button>}
            <Button component={Link} href="/#catalogo" size="small" color="inherit" sx={{ flexShrink: 0, px: { xs: .7, sm: 1.2 } }}>Ofertas</Button>
            <Button component={Link} href="/#encomendas" size="small" color="inherit" sx={{ flexShrink: 0, px: { xs: .7, sm: 1.2 } }}>Personalizados</Button>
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
                <Button key={subcategory} component={Link} href={subcategory === "Encomendas personalizadas" ? "/#encomendas" : "/#catalogo"} onClick={closeCategoryMenu} color="inherit" endIcon={<ChevronRightRounded />} sx={{ justifyContent: "space-between", textAlign: "left", px: 1.2, minHeight: 40, borderRadius: 2, fontSize: { xs: ".76rem", sm: ".86rem" }, "&:hover": { color: "primary.main", bgcolor: "action.hover" } }}>
                  {subcategory}
                </Button>
              ))}
            </Stack>
          </Box>
        </Box>
      </Popover>
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </Box>
  );
}
