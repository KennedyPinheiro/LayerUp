"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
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
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import MarketplaceHeader from "./marketplace-header";
import CustomOrderCard from "./custom-order-card";
import ProductCard from "./product-card";
import OrderStatusPreview from "./order-status-preview";
import { produtos } from "@/lib/products";
import MarketplaceFooter from "./marketplace-footer";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { mapearProdutoBanco, type ProdutoBanco } from "@/lib/catalog";
import AuthDialog from "./auth-dialog";
import { useToast } from "@/components/ui/toast-provider";

const categorias = ["Todos", "Acessórios", "Colecionáveis", "Personalizados", "Natal", "Halloween", "Dia dos Namorados", "Dia das Mães", "Dia dos Pais", "Páscoa", "Aniversário", "Formatura", "Presentes"];

export default function MarketplaceView() {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("Todos");
  const [catalogo, setCatalogo] = useState(produtos);
  const [highlightIds, setHighlightIds] = useState<number[]>([]);
  const router = useRouter();
  const { showToast } = useToast();
  const [modalEncomenda, setModalEncomenda] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [nomePeca, setNomePeca] = useState("");
  const [descricaoPeca, setDescricaoPeca] = useState("");
  const [dimensoes, setDimensoes] = useState("");
  const [formaEntrega, setFormaEntrega] = useState("combinar");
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
      void Promise.all([
        supabase.rpc("layerup_listar_produtos_visiveis", { p_produto_id: null }),
        supabase.rpc("layerup_listar_destaques_home"),
      ]).then(([catalogResult, highlightsResult]) => {
        if (!active) return;
        if (catalogResult.error) {
          showToast("error", `Não foi possível carregar o catálogo: ${catalogResult.error.message}`);
          return;
        }
        const mapped = ((catalogResult.data ?? []) as ProdutoBanco[]).map(mapearProdutoBanco);
        setCatalogo(mapped);
        setHighlightIds(highlightsResult.error
          ? mapped.sort((a, b) => Number(Boolean(b.destaqueHome)) - Number(Boolean(a.destaqueHome)) || Number(Boolean(b.precoDesconto)) - Number(Boolean(a.precoDesconto)) || b.id - a.id).slice(0, 12).map((product) => product.id)
          : ((highlightsResult.data ?? []) as ProdutoBanco[]).map((product) => Number(product.id)));
      });
    }
    return () => { active = false; };
  }, [showToast]);
  const produtosDestaque = useMemo(() => {
    if (!highlightIds.length) return catalogo.slice(0, 12);
    const productsById = new Map(catalogo.map((product) => [product.id, product]));
    return highlightIds.map((id) => productsById.get(id)).filter((product): product is (typeof catalogo)[number] => Boolean(product));
  }, [catalogo, highlightIds]);
  const produtosFiltrados = useMemo(() => produtosDestaque.filter((produto) => {
    const combinaBusca = `${produto.nome} ${produto.categoria}`.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"));
    return combinaBusca && (categoria === "Todos" || produto.categoria === categoria);
  }), [busca, categoria, produtosDestaque]);

  const enviarEncomenda = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Configure o Supabase para enviar uma encomenda.");
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setModalEncomenda(false);
      setAuthOpen(true);
      return;
    }
    const { data: vendedorResponsavel, error: vendedorError } = await supabase.rpc("layerup_vendedor_principal_id");
    if (vendedorError || !vendedorResponsavel) {
      showToast("error", "A operação da loja ainda não está configurada.");
      return;
    }
    const { error } = await supabase.from("encomendas_personalizadas").insert({
      codigo: `ENC-${Date.now().toString().slice(-8)}`,
      comprador_id: user.id,
      vendedor_id: vendedorResponsavel,
      nome_peca: nomePeca.trim(),
      descricao: descricaoPeca.trim(),
      medidas_cm: dimensoes.trim(),
      forma_entrega: formaEntrega,
    });
    if (error) {
      showToast("error", `Não foi possível enviar a solicitação: ${error.message}`);
      return;
    }
    setModalEncomenda(false);
    showToast("success", "Solicitação registrada. Ela está aguardando orçamento do vendedor.");
    setNomePeca("");
    setDescricaoPeca("");
    setDimensoes("");
  };

  return (
    <Box className="layerup-enter" sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
      <MarketplaceHeader busca={busca} onBuscaChange={setBusca} catalogo={catalogo} />
      <Container maxWidth={false} sx={{ flex: 1, width: "100%", px: { xs: 1.2, sm: 3, md: 4, lg: 5, xl: 7 }, pt: { xs: 1.5, sm: 3, lg: 4 }, pb: { xs: 3.5, sm: 5 } }}>
        <Paper
          className="layerup-enter"
          elevation={0}
          sx={{ position: "relative", overflow: "hidden", minHeight: { xs: 300, sm: 370, lg: 420 }, borderRadius: { xs: 3, sm: 4.5, lg: 6 }, p: { xs: 2, sm: 4, md: 5, lg: 7 }, display: "flex", alignItems: "center", border: 1, borderColor: "divider", background: (theme) => theme.palette.mode === "light" ? "linear-gradient(118deg, #211c2d 0%, #302443 56%, #604497 100%)" : "linear-gradient(118deg, #201b29 0%, #2f2441 56%, #594188 100%)" }}
        >
          <Box sx={{ position: "absolute", width: 400, height: 400, border: "1px solid rgba(255,255,255,.1)", borderRadius: "50%", right: { xs: -240, md: -130 }, top: -160, boxShadow: "0 0 0 40px rgba(255,255,255,.025), 0 0 0 90px rgba(255,255,255,.025)" }} />
          <Box className="layerup-orbit-drift" sx={{ position: "absolute", width: { xs: 130, md: 200 }, height: { xs: 130, md: 200 }, borderRadius: "34% 66% 62% 38% / 41% 44% 56% 59%", right: { xs: 22, md: 95 }, bottom: { xs: -20, md: -30 }, bgcolor: "rgba(213,195,255,.14)", border: "1px solid rgba(255,255,255,.16)", display: { xs: "none", sm: "block" } }} />
          <Stack spacing={{ xs: 1.35, sm: 2.2 }} sx={{ position: "relative", zIndex: 1, width: { md: "58%" }, maxWidth: 760 }}>
            <Chip icon={<AutoAwesomeRounded sx={{ "&&": { color: "#d7c7ff" } }} />} label="IMPRESSÃO 3D · DESIGN DO SEU JEITO" sx={{ alignSelf: "flex-start", bgcolor: "rgba(255,255,255,.11)", color: "#e9ddff", fontWeight: 750, letterSpacing: ".055em", fontSize: 10, border: "1px solid rgba(255,255,255,.1)" }} />
            <Typography variant="h1" sx={{ color: "#fff", fontSize: { xs: "2.15rem", sm: "3.4rem", md: "4.2rem" }, fontWeight: 820, lineHeight: 1.03, letterSpacing: "-.065em" }}>Peças únicas.<br /><Box component="span" sx={{ color: "#c9b5ff" }}>Feitas para durar.</Box></Typography>
            <Typography sx={{ color: "rgba(255,255,255,.72)", fontSize: { xs: ".98rem", md: "1.08rem" }, lineHeight: 1.7, maxWidth: 450 }}>Objetos impressos em 3D para deixar sua rotina mais bonita, prática e com a sua cara.</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap sx={{ pt: .3, alignItems: { xs: "stretch", sm: "flex-start" }, flexWrap: "wrap", maxWidth: { xs: 300, sm: "none" } }}>
              <Button variant="contained" color="secondary" endIcon={<ArrowForwardRounded />} onClick={() => document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" })} sx={{ color: (theme) => theme.palette.mode === "light" ? "#281d3c" : "#fff", minHeight: 42, "&:hover": { bgcolor: "#e2d7ff", color: "#281d3c" } }}>Explorar produtos</Button>
              <Button variant="outlined" onClick={() => setModalEncomenda(true)} sx={{ color: "#fff", minHeight: 42, borderColor: "rgba(255,255,255,.32)", "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,.08)" } }}>Criar peça personalizada</Button>
            </Stack>
          </Stack>
          <Box className="layerup-float" sx={{ display: { xs: "none", md: "block" }, position: "absolute", right: { md: "12%", xl: "16%" }, top: "50%", transform: "translateY(-50%) rotate(8deg)", width: { md: 145, lg: 170, xl: 190 }, height: { md: 168, lg: 198, xl: 220 }, borderRadius: "18px 18px 52px 52px", background: "linear-gradient(120deg, #dbcdfc, #9271d9 65%, #65499d)", boxShadow: "0 35px 48px rgba(0,0,0,.25), inset 12px 0 16px rgba(255,255,255,.25), inset -14px 0 16px rgba(42,26,73,.25)", "&::before": { content: '""', position: "absolute", left: "50%", top: 8, transform: "translateX(-50%)", width: "80%", height: 29, borderRadius: "50%", bgcolor: "#35254f", border: "2px solid rgba(255,255,255,.35)" }, "&::after": { content: '""', position: "absolute", left: 15, right: 15, top: 60, height: 2, bgcolor: "rgba(255,255,255,.3)", boxShadow: "0 12px rgba(255,255,255,.22), 0 24px rgba(255,255,255,.18), 0 36px rgba(255,255,255,.14), 0 48px rgba(255,255,255,.1)" } }} />
        </Paper>

        <Box id="catalogo" sx={{ scrollMarginTop: 100, pt: { xs: 2, md: 3 } }}>
          <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "flex-end" }, gap: 2 }}>
            <Box><Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>Escolha algo especial</Typography><Typography variant="h4" sx={{ mt: .2, fontSize: { xs: "1.65rem", sm: "2rem" }, fontWeight: 800, letterSpacing: "-.045em" }}>Destaques da loja</Typography></Box>
            <Button variant="text" endIcon={<ArrowForwardRounded />} onClick={() => router.push("/busca?q=")} sx={{ px: 0 }}>Ver todos</Button>
          </Stack>
          <Stack direction="row" spacing={{ xs: .65, sm: 1 }} sx={{ mt: { xs: 1.6, sm: 2.5 }, mb: { xs: 1.6, sm: 2.5 }, overflowX: "auto", pb: .5, "&::-webkit-scrollbar": { display: "none" } }}>
            {categorias.map((item) => <Chip key={item} label={item} onClick={() => setCategoria(item)} variant={categoria === item ? "filled" : "outlined"} color={categoria === item ? "primary" : "default"} sx={{ fontWeight: categoria === item ? 700 : 550, borderColor: "divider", flexShrink: 0, height: { xs: 33, sm: 37 }, px: { xs: .1, sm: .4 }, fontSize: { xs: ".75rem", sm: ".8125rem" } }} />)}
          </Stack>
          {produtosFiltrados.length ? <Box className="layerup-stagger" sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))", lg: "repeat(5, minmax(0, 1fr))", xl: "repeat(6, minmax(0, 1fr))" }, gap: { xs: .75, sm: 1.7, md: 2, lg: 2.2 } }}>
            {produtosFiltrados.map((produto) => <ProductCard key={produto.id} produto={produto} onAdicionar={(item) => router.push(`/produto/${item.id}`)} />)}
          </Box> : <Paper variant="outlined" sx={{ p: 5, textAlign: "center", borderStyle: "dashed" }}><Typography color="text.secondary">Nenhum produto encontrado para essa busca.</Typography><Button startIcon={<RestartAltRounded />} onClick={() => { setBusca(""); setCategoria("Todos"); }} sx={{ mt: 1 }}>Limpar filtros</Button></Paper>}
        </Box>

        <ScrollReveal><CustomOrderCard onSolicitar={() => setModalEncomenda(true)} /></ScrollReveal>
        <ScrollReveal><OrderStatusPreview /></ScrollReveal>
      </Container>

      <Dialog open={modalEncomenda} onClose={() => setModalEncomenda(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 800 }}>Conte sua ideia</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>O vendedor analisa as medidas, confirma a viabilidade e combina o preço com você pelo chat.</Typography>
          <Stack spacing={2}>
            <TextField label="O que você gostaria de criar?" value={nomePeca} onChange={(event) => setNomePeca(event.target.value)} fullWidth />
            <TextField label="Descreva sua ideia" value={descricaoPeca} onChange={(event) => setDescricaoPeca(event.target.value)} multiline minRows={3} fullWidth />
            <TextField label="Medidas aproximadas (cm)" value={dimensoes} onChange={(event) => setDimensoes(event.target.value)} placeholder="Largura × profundidade × altura" fullWidth />
            <Typography variant="body2" color="text.secondary">Sua solicitação será enviada à equipe da LayerUp.</Typography>
            <TextField select label="Como prefere receber?" value={formaEntrega} onChange={(event) => setFormaEntrega(event.target.value)}><MenuItem value="combinar">Combinar retirada ou entrega</MenuItem><MenuItem value="retirada">Retirada presencial</MenuItem><MenuItem value="entrega">Entrega a combinar</MenuItem></TextField>
            <Typography variant="caption" color="text.secondary">A solicitação fica aguardando análise do vendedor. O preço será definido na negociação antes da produção.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}><Button onClick={() => setModalEncomenda(false)} color="inherit">Cancelar</Button><Button variant="contained" disabled={!nomePeca.trim() || !descricaoPeca.trim()} onClick={enviarEncomenda}>Enviar solicitação</Button></DialogActions>
      </Dialog>
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={() => { setAuthOpen(false); void enviarEncomenda(); }} description="Entre ou crie sua conta para enviar sua encomenda personalizada." />
      <MarketplaceFooter />
    </Box>
  );
}
