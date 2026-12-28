"use client";

import { useMemo, useState } from "react";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import ShoppingBagRounded from "@mui/icons-material/ShoppingBagRounded";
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
import CustomOrderCard from "./custom-order-card";
import ProductCard, { type Product } from "./product-card";
import OrderStatusPreview from "./order-status-preview";

const produtos: Product[] = [
  { id: 1, nome: "Vaso orgânico Aura", categoria: "Decoração", preco: 79.9, precoDesconto: 64.9, kind: "vaso", tag: "-19%" },
  { id: 2, nome: "Luminária Nuvem", categoria: "Casa e iluminação", preco: 129.9, kind: "luminaria", tag: "Mais vendido" },
  { id: 3, nome: "Organizador Modular", categoria: "Organização", preco: 54.9, precoDesconto: 44.9, kind: "organizador", tag: "-18%" },
  { id: 4, nome: "Suporte de mesa Arc", categoria: "Acessórios", preco: 39.9, kind: "suporte" },
  { id: 5, nome: "Vaso Mini Nilo", categoria: "Decoração", preco: 34.9, kind: "vaso" },
  { id: 6, nome: "Base para fones Loop", categoria: "Acessórios", preco: 49.9, kind: "suporte", tag: "Novo" },
  { id: 7, nome: "Porta-canetas Bloco", categoria: "Organização", preco: 29.9, kind: "organizador" },
  { id: 8, nome: "Luminária Orbital", categoria: "Casa e iluminação", preco: 149.9, kind: "luminaria" },
];
const categorias = ["Todos", "Decoração", "Casa e iluminação", "Organização", "Acessórios"];

export default function MarketplaceView() {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("Todos");
  const [quantidadeNoCarrinho, setQuantidadeNoCarrinho] = useState(0);
  const [avisoCarrinho, setAvisoCarrinho] = useState(false);
  const [modalEncomenda, setModalEncomenda] = useState(false);
  const [encomendaEnviada, setEncomendaEnviada] = useState(false);
  const [nomePeca, setNomePeca] = useState("");
  const [descricaoPeca, setDescricaoPeca] = useState("");
  const [dimensoes, setDimensoes] = useState("");
  const produtosFiltrados = useMemo(() => produtos.filter((produto) => {
    const combinaBusca = `${produto.nome} ${produto.categoria}`.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"));
    return combinaBusca && (categoria === "Todos" || produto.categoria === categoria);
  }), [busca, categoria]);

  const enviarEncomenda = () => {
    setModalEncomenda(false);
    setEncomendaEnviada(true);
    setNomePeca("");
    setDescricaoPeca("");
    setDimensoes("");
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default", color: "text.primary", pb: 7 }}>
      <MarketplaceHeader quantidadeNoCarrinho={quantidadeNoCarrinho} busca={busca} onBuscaChange={setBusca} />
      <Container maxWidth={false} sx={{ width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, pt: { xs: 2, sm: 3, lg: 4 } }}>
        <Paper
          elevation={0}
          sx={{ position: "relative", overflow: "hidden", minHeight: { xs: 330, sm: 370, lg: 420 }, borderRadius: { xs: 3.5, sm: 4.5, lg: 6 }, p: { xs: 2.5, sm: 4, md: 5, lg: 7 }, display: "flex", alignItems: "center", border: 1, borderColor: "divider", background: (theme) => theme.palette.mode === "light" ? "linear-gradient(118deg, #211c2d 0%, #302443 56%, #604497 100%)" : "linear-gradient(118deg, #201b29 0%, #2f2441 56%, #594188 100%)" }}
        >
          <Box sx={{ position: "absolute", width: 400, height: 400, border: "1px solid rgba(255,255,255,.1)", borderRadius: "50%", right: { xs: -240, md: -130 }, top: -160, boxShadow: "0 0 0 40px rgba(255,255,255,.025), 0 0 0 90px rgba(255,255,255,.025)" }} />
          <Box sx={{ position: "absolute", width: { xs: 130, md: 200 }, height: { xs: 130, md: 200 }, borderRadius: "34% 66% 62% 38% / 41% 44% 56% 59%", right: { xs: 22, md: 95 }, bottom: { xs: -20, md: -30 }, bgcolor: "rgba(213,195,255,.14)", border: "1px solid rgba(255,255,255,.16)", transform: "rotate(-18deg)", display: { xs: "none", sm: "block" } }} />
          <Stack spacing={{ xs: 1.7, sm: 2.2 }} sx={{ position: "relative", zIndex: 1, width: { md: "58%" }, maxWidth: 760 }}>
            <Chip icon={<AutoAwesomeRounded sx={{ "&&": { color: "#d7c7ff" } }} />} label="IMPRESSÃO 3D · DESIGN DO SEU JEITO" sx={{ alignSelf: "flex-start", bgcolor: "rgba(255,255,255,.11)", color: "#e9ddff", fontWeight: 750, letterSpacing: ".055em", fontSize: 10, border: "1px solid rgba(255,255,255,.1)" }} />
            <Typography variant="h1" sx={{ color: "#fff", fontSize: { xs: "2.55rem", sm: "3.4rem", md: "4.2rem" }, fontWeight: 820, lineHeight: 1.03, letterSpacing: "-.065em" }}>Peças únicas.<br /><Box component="span" sx={{ color: "#c9b5ff" }}>Feitas para durar.</Box></Typography>
            <Typography sx={{ color: "rgba(255,255,255,.72)", fontSize: { xs: ".98rem", md: "1.08rem" }, lineHeight: 1.7, maxWidth: 450 }}>Objetos impressos em 3D para deixar sua rotina mais bonita, prática e com a sua cara.</Typography>
            <Stack direction="row" spacing={1.2} flexWrap="wrap" useFlexGap sx={{ pt: .3 }}>
              <Button variant="contained" color="secondary" endIcon={<ArrowForwardRounded />} onClick={() => document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" })} sx={{ color: "#281d3c", "&:hover": { bgcolor: "#e2d7ff" } }}>Explorar produtos</Button>
              <Button variant="outlined" onClick={() => setModalEncomenda(true)} sx={{ color: "#fff", borderColor: "rgba(255,255,255,.32)", "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,.08)" } }}>Criar peça personalizada</Button>
            </Stack>
          </Stack>
          <Box sx={{ display: { xs: "none", md: "block" }, position: "absolute", right: { md: "12%", xl: "16%" }, top: "50%", transform: "translateY(-50%) rotate(8deg)", width: { md: 145, lg: 170, xl: 190 }, height: { md: 168, lg: 198, xl: 220 }, borderRadius: "18px 18px 52px 52px", background: "linear-gradient(120deg, #dbcdfc, #9271d9 65%, #65499d)", boxShadow: "0 35px 48px rgba(0,0,0,.25), inset 12px 0 16px rgba(255,255,255,.25), inset -14px 0 16px rgba(42,26,73,.25)", "&::before": { content: '""', position: "absolute", left: "50%", top: 8, transform: "translateX(-50%)", width: "80%", height: 29, borderRadius: "50%", bgcolor: "#35254f", border: "2px solid rgba(255,255,255,.35)" }, "&::after": { content: '""', position: "absolute", left: 15, right: 15, top: 60, height: 2, bgcolor: "rgba(255,255,255,.3)", boxShadow: "0 12px rgba(255,255,255,.22), 0 24px rgba(255,255,255,.18), 0 36px rgba(255,255,255,.14), 0 48px rgba(255,255,255,.1)" } }} />
        </Paper>

        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={1.5} sx={{ py: 3.2, px: { xs: .3, sm: 1 } }}>
          <Stack direction="row" spacing={1.2} alignItems="center"><Box sx={{ width: 38, height: 38, display: "grid", placeItems: "center", borderRadius: 2.5, bgcolor: "secondary.main", color: "primary.main" }}><LocalShippingOutlined fontSize="small" /></Box><Box><Typography variant="body2" fontWeight={700}>Retirada ou entrega combinada</Typography><Typography variant="caption" color="text.secondary">Pagamento presencial no recebimento</Typography></Box></Stack>
          <Stack direction="row" spacing={1.2} alignItems="center"><Box sx={{ width: 38, height: 38, display: "grid", placeItems: "center", borderRadius: 2.5, bgcolor: "secondary.main", color: "primary.main" }}><CheckCircleRounded fontSize="small" /></Box><Box><Typography variant="body2" fontWeight={700}>Preço claro no catálogo</Typography><Typography variant="caption" color="text.secondary">Descontos aparecem no produto</Typography></Box></Stack>
          <Stack direction="row" spacing={1.2} alignItems="center"><Box sx={{ width: 38, height: 38, display: "grid", placeItems: "center", borderRadius: 2.5, bgcolor: "secondary.main", color: "primary.main" }}><ShoppingBagRounded fontSize="small" /></Box><Box><Typography variant="body2" fontWeight={700}>Encomendas sob medida</Typography><Typography variant="caption" color="text.secondary">Converse sobre sua ideia</Typography></Box></Stack>
        </Stack>

        <Box id="catalogo" sx={{ scrollMarginTop: 100, pt: { xs: 2, md: 3 } }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "flex-end" }} gap={2}>
            <Box><Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>Escolha algo especial</Typography><Typography variant="h4" sx={{ mt: .2, fontSize: { xs: "1.65rem", sm: "2rem" }, fontWeight: 800, letterSpacing: "-.045em" }}>Destaques da loja</Typography></Box>
            <Button variant="text" endIcon={<ArrowForwardRounded />} sx={{ px: 0 }}>Ver todos</Button>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ mt: 2.5, mb: 2.5, overflowX: "auto", pb: .5, "&::-webkit-scrollbar": { display: "none" } }}>
            {categorias.map((item) => <Chip key={item} label={item} onClick={() => setCategoria(item)} variant={categoria === item ? "filled" : "outlined"} color={categoria === item ? "primary" : "default"} sx={{ fontWeight: categoria === item ? 700 : 550, borderColor: "divider", flexShrink: 0, height: 37, px: .4 }} />)}
          </Stack>
          {produtosFiltrados.length ? <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))", lg: "repeat(5, minmax(0, 1fr))", xl: "repeat(6, minmax(0, 1fr))" }, gap: { xs: 1.1, sm: 1.7, md: 2, lg: 2.2 } }}>
            {produtosFiltrados.map((produto) => <ProductCard key={produto.id} produto={produto} onAdicionar={() => { setQuantidadeNoCarrinho((atual) => atual + 1); setAvisoCarrinho(true); }} />)}
          </Box> : <Paper variant="outlined" sx={{ p: 5, textAlign: "center", borderStyle: "dashed" }}><Typography color="text.secondary">Nenhum produto encontrado para essa busca.</Typography><Button startIcon={<RestartAltRounded />} onClick={() => { setBusca(""); setCategoria("Todos"); }} sx={{ mt: 1 }}>Limpar filtros</Button></Paper>}
        </Box>

        <CustomOrderCard onSolicitar={() => setModalEncomenda(true)} />
        <OrderStatusPreview />
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} gap={1} sx={{ mt: 6, pt: 3, borderTop: 1, borderColor: "divider" }}>
          <Typography variant="body2" color="text.secondary">© 2026 LayerUp · Impressão 3D com personalidade</Typography>
          <Typography variant="caption" color="text.secondary">Pagamento combinado presencialmente na retirada ou entrega.</Typography>
        </Stack>
      </Container>

      <Dialog open={modalEncomenda} onClose={() => setModalEncomenda(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 800 }}>Conte sua ideia</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>O vendedor analisa as medidas, confirma a viabilidade e combina o preço com você pelo chat.</Typography>
          <Stack spacing={2}>
            <TextField label="O que você gostaria de criar?" value={nomePeca} onChange={(event) => setNomePeca(event.target.value)} fullWidth />
            <TextField label="Descreva sua ideia" value={descricaoPeca} onChange={(event) => setDescricaoPeca(event.target.value)} multiline minRows={3} fullWidth />
            <TextField label="Medidas aproximadas (cm)" value={dimensoes} onChange={(event) => setDimensoes(event.target.value)} placeholder="Largura × profundidade × altura" fullWidth />
            <TextField select label="Como prefere receber?" defaultValue="combinar"><MenuItem value="combinar">Combinar retirada ou entrega</MenuItem><MenuItem value="retirada">Retirada presencial</MenuItem><MenuItem value="entrega">Entrega a combinar</MenuItem></TextField>
            <Typography variant="caption" color="text.secondary">A solicitação fica aguardando análise do vendedor. O preço será definido na negociação antes da produção.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}><Button onClick={() => setModalEncomenda(false)} color="inherit">Cancelar</Button><Button variant="contained" disabled={!nomePeca.trim() || !descricaoPeca.trim()} onClick={enviarEncomenda}>Enviar solicitação</Button></DialogActions>
      </Dialog>
      <Snackbar open={avisoCarrinho} autoHideDuration={2200} onClose={() => setAvisoCarrinho(false)} message="Produto adicionado ao carrinho" anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
      <Snackbar open={encomendaEnviada} autoHideDuration={3500} onClose={() => setEncomendaEnviada(false)} message="Prévia da solicitação · aguardando orçamento do vendedor" anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
    </Box>
  );
}
