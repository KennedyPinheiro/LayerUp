"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import AddRounded from "@mui/icons-material/AddRounded";
import AdminPanelSettingsOutlined from "@mui/icons-material/AdminPanelSettingsOutlined";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import PersonRemoveOutlined from "@mui/icons-material/PersonRemoveOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AuthDialog from "./auth-dialog";
import MarketplaceFooter from "./marketplace-footer";
import MarketplaceHeader from "./marketplace-header";
import WhatsappConnectionCard from "./whatsapp-connection-card";
import { useToast } from "@/components/ui/toast-provider";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type SellerRow = { email: string; nome: string; criadoEm: string };
type AdminUser = { id: string; app_metadata?: Record<string, unknown> };

export default function AdminDashboard() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [adminReady, setAdminReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(true);
  const [email, setEmail] = useState("");
  const [vendedores, setVendedores] = useState<SellerRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAdminReady(true);
      return;
    }
    const aplicarUsuario = (current: AdminUser | null) => {
      setUser(current);
      setAdminReady(true);
      const allowed = current?.app_metadata?.tipo_perfil === "admin";
      setAuthOpen(!current);
      if (allowed) setAuthOpen(false);
    };
    void supabase.auth.getUser().then(({ data }) => aplicarUsuario(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => aplicarUsuario(session?.user ?? null), 0);
    });
    return () => subscription.unsubscribe();
  }, []);

  const carregarVendedores = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/vendedores", { cache: "no-store" });
      const result = await response.json() as { vendedores?: SellerRow[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível carregar os vendedores.");
      setVendedores(result.vendedores ?? []);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Não foi possível carregar os vendedores.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.app_metadata?.tipo_perfil === "admin") void carregarVendedores();
  }, [user?.app_metadata?.tipo_perfil, carregarVendedores]);

  const cadastrarVendedor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/admin/vendedores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const result = await response.json() as { error?: string; mensagem?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível cadastrar o vendedor.");
      setEmail("");
      showToast("success", result.mensagem ?? "Acesso de vendedor concedido.");
      await carregarVendedores();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Não foi possível cadastrar o vendedor.");
    } finally {
      setSaving(false);
    }
  };

  const removerVendedor = async (sellerEmail: string) => {
    try {
      const response = await fetch("/api/admin/vendedores", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: sellerEmail }),
      });
      const result = await response.json() as { error?: string; mensagem?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível remover o vendedor.");
      showToast("success", result.mensagem ?? "Acesso de vendedor removido.");
      await carregarVendedores();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Não foi possível remover o vendedor.");
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default", color: "text.primary" }}>
      <MarketplaceHeader busca="" onBuscaChange={() => undefined} />
      <Container maxWidth={false} sx={{ flex: 1, width: "100%", px: { xs: 1.5, sm: 3, md: 4, lg: 5, xl: 7 }, py: { xs: 2.5, sm: 4 } }}>
        <Button component={Link} href="/minha-conta" startIcon={<ArrowBackRounded />} color="inherit" sx={{ mb: 2, px: 0 }}>Minha conta</Button>
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, gap: 2, mb: 3 }}>
          <Box>
            <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".12em" }}>ADMINISTRAÇÃO</Typography>
            <Typography variant="h1" sx={{ fontSize: { xs: "1.9rem", sm: "2.6rem" }, fontWeight: 850, letterSpacing: "-.055em" }}>Acesso de vendedores</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Conceda ou remova acesso ao painel usando o e-mail da conta LayerUp ou da identidade Google vinculada.</Typography>
          </Box>
          {user?.app_metadata?.tipo_perfil === "admin" && <Button component={Link} href="/painel-vendedor" variant="outlined" startIcon={<StorefrontOutlined />} sx={{ borderRadius: 2.5 }}>Meu painel de vendedor</Button>}
        </Stack>

        {!adminReady ? <Paper variant="outlined" sx={{ p: 3, borderRadius: 4 }}>Verificando acesso…</Paper> : !user ? <Paper variant="outlined" sx={{ p: 4, borderRadius: 4, textAlign: "center" }}><AdminPanelSettingsOutlined sx={{ fontSize: 42, color: "primary.main" }} /><Typography variant="h6" sx={{ mt: 1 , fontWeight: 800}}>Entre com a conta Admin</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Esta área gerencia quem pode vender na LayerUp.</Typography><Button onClick={() => setAuthOpen(true)} variant="contained" sx={{ mt: 2 }}>Entrar</Button></Paper> : user.app_metadata?.tipo_perfil !== "admin" ? <Alert severity="error" sx={{ borderRadius: 3 }}>Sua conta não tem acesso à administração do LayerUp.</Alert> : <Stack spacing={2.5}>
          <WhatsappConnectionCard />
          <Paper component="form" onSubmit={cadastrarVendedor} variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: { xs: 3, sm: 3.5 } }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>Adicionar vendedor</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: .4, mb: 2 }}>A pessoa precisa entrar no LayerUp ao menos uma vez com a conta Google. Use o mesmo e-mail exibido nessa conta.</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2} sx={{ maxWidth: 720 }}>
              <TextField type="email" label="E-mail da conta" value={email} onChange={(event) => setEmail(event.target.value)} required fullWidth autoComplete="email" />
              <Button type="submit" variant="contained" disabled={saving} startIcon={<AddRounded />} sx={{ minWidth: { sm: 190 }, minHeight: 56, borderRadius: 2.5 }}>{saving ? "Salvando…" : "Conceder acesso"}</Button>
            </Stack>
          </Paper>

          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: { xs: 3, sm: 3.5 } }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1, mb: 1.5 }}>
              <Box><Typography variant="h6" sx={{ fontWeight: 800 }}>Vendedores ativos</Typography><Typography variant="body2" color="text.secondary">{vendedores.length} {vendedores.length === 1 ? "conta autorizada" : "contas autorizadas"}</Typography></Box>
              {loading && <Typography variant="caption" color="text.secondary">Atualizando…</Typography>}
            </Stack>
            {vendedores.length ? <Stack spacing={1}>
              {vendedores.map((seller) => <Paper key={seller.email} variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.5, flexWrap: "wrap", bgcolor: "background.default" }}>
                <Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 750 }}>{seller.nome}</Typography><Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>{seller.email}</Typography></Box>
                <Button color="inherit" size="small" onClick={() => void removerVendedor(seller.email)} startIcon={<PersonRemoveOutlined />} sx={{ borderRadius: 2.2, color: "text.secondary", "&:hover": { color: "error.main", bgcolor: "action.hover" } }}>Remover acesso</Button>
              </Paper>)}
            </Stack> : !loading && <Alert severity="info" sx={{ borderRadius: 2.5 }}>Ainda não há contas de vendedor além do Admin.</Alert>}
          </Paper>
        </Stack>}
      </Container>
      <MarketplaceFooter />
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} description="Entre com a conta administradora do LayerUp." />
    </Box>
  );
}

