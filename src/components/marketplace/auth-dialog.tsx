"use client";

import { Fragment, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Google from "@mui/icons-material/Google";
import LockOutlined from "@mui/icons-material/LockOutlined";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import AlternateEmailRounded from "@mui/icons-material/AlternateEmailRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useThemeMode } from "@/components/theme/theme-mode-provider";
import { useToast } from "@/components/ui/toast-provider";
import LegalDocumentDialog, { type LegalDocument } from "./legal-document-dialog";

type AuthDialogProps = { open: boolean; onClose: () => void; onAuthenticated?: () => void; description?: string };
type AuthMode = "entrar" | "cadastro";
const REMEMBERED_EMAIL_KEY = "layerup-ultimo-email-login";
const TERMOS_VERSION = "2027-01-01";
const PRIVACIDADE_VERSION = "2027-01-01";

function getSiteOrigin() {
  // O callback OAuth precisa acompanhar o domínio real de onde o usuário iniciou
  // o login; a variável pública pode ficar desatualizada entre aliases da Vercel.
  if (typeof window !== "undefined") return window.location.origin;
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configuredUrl) return "https://layer-up-gamma.vercel.app";
  try {
    return new URL(configuredUrl).origin;
  } catch {
    return "https://layer-up-gamma.vercel.app";
  }
}

export default function AuthDialog({ open, onClose, onAuthenticated, description }: AuthDialogProps) {
  const router = useRouter();
  const { mode } = useThemeMode();
  const { showToast } = useToast();
  const [modo, setModo] = useState<AuthMode>("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [lembrarEmail, setLembrarEmail] = useState(false);
  const [aceitouDocumentos, setAceitouDocumentos] = useState(false);
  const [legalDocument, setLegalDocument] = useState<LegalDocument | null>(null);
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    try {
      const rememberedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY);
      if (rememberedEmail) {
        setEmail(rememberedEmail);
        setLembrarEmail(true);
      }
    } catch {
      // O login continua disponível se o armazenamento local estiver bloqueado.
    }
  }, []);

  const limparMensagens = () => {
    setErro("");
  };

  const alterarLembrarEmail = (checked: boolean) => {
    setLembrarEmail(checked);
    try {
      if (checked && email.trim()) localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      if (!checked) localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    } catch {
      // O armazenamento local é opcional.
    }
  };

  const entrarComGoogle = async () => {
    limparMensagens();
    if (modo === "cadastro" && !aceitouDocumentos) {
      setErro("Leia e aceite os Termos de Uso e o Aviso de Privacidade para continuar.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Configure as variáveis do Supabase para ativar o login.");
      return;
    }

    setCarregando(true);
    const next = `${window.location.pathname}${window.location.search}`;
    const redirectTo = new URL("/auth/callback", getSiteOrigin());
    redirectTo.searchParams.set("next", next);
    if (modo === "cadastro") redirectTo.searchParams.set("aceite", `${TERMOS_VERSION}:${PRIVACIDADE_VERSION}`);
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo.toString() },
    });
    if (authError) {
      showToast("error", authError.message);
      setCarregando(false);
    }
  };

  const enviarFormulario = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    limparMensagens();
    if (modo === "cadastro" && senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }
    if (modo === "cadastro" && !aceitouDocumentos) {
      setErro("Leia e aceite os Termos de Uso e o Aviso de Privacidade para continuar.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Configure as variáveis do Supabase para ativar o login.");
      return;
    }

    if (modo === "entrar") {
      try {
        if (lembrarEmail) localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
        else localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      } catch {
        // Persistir o e-mail é opcional e não deve bloquear a autenticação.
      }
    }

    setCarregando(true);
    const result = modo === "entrar"
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
      : await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: {
            data: {
              nome: nome.trim(),
              tipo_perfil: "comprador",
              layerup_aceite_termos: TERMOS_VERSION,
              layerup_aceite_privacidade: PRIVACIDADE_VERSION,
              layerup_aceite_origem: "cadastro_email",
            },
            emailRedirectTo: `${getSiteOrigin()}/auth/callback?next=${encodeURIComponent(window.location.pathname + window.location.search)}`,
          },
        });

    setCarregando(false);
    if (result.error) {
      const message = modo === "entrar"
        ? "E-mail ou senha incorretos. Confira os dados e tente novamente."
        : "Não foi possível concluir o cadastro. Confira os dados e tente novamente; se já tiver uma conta, entre nela.";
      setErro("");
      showToast("error", message);
      return;
    }

    if (modo === "cadastro" && !result.data.session) {
      setAceitouDocumentos(false);
      showToast("success", "Conta criada. Confira seu e-mail para confirmar o cadastro.");
      return;
    }

    setAceitouDocumentos(false);
    onAuthenticated?.();
    onClose();
    router.refresh();
  };

  return (
    <Fragment>
    <Dialog open={open} onClose={() => { setAceitouDocumentos(false); setLegalDocument(null); onClose(); }} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { width: { xs: "calc(100% - 24px)", sm: 520 }, maxWidth: "none", borderRadius: { xs: "18px", sm: "22px" }, overflow: "hidden" } } }}>
      <Box sx={{ px: { xs: 2.5, sm: 3.5 }, pt: 3, pb: 2.2, textAlign: "center", background: (theme) => theme.palette.mode === "light" ? "linear-gradient(135deg, #f2edff, #fff)" : "linear-gradient(135deg, #302544, #1b191f)" }}>
        <Box sx={{ position: "relative", width: 200, height: 46, mx: "auto", mb: 1.2, borderRadius: 2, overflow: "hidden" }}>
          <Box component="img" src={mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"} alt="LayerUp" sx={{ position: "absolute", width: 220, maxWidth: "none", height: "auto", left: -12, top: -11, mixBlendMode: mode === "light" ? "multiply" : "normal" }} />
        </Box>
        <Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.04em" }}>Acesse sua conta</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: .6 }}>{description ?? "Entre para acompanhar seus pedidos e salvar seus produtos."}</Typography>
      </Box>

      <DialogContent sx={{ px: { xs: 2.5, sm: 4 }, pt: 0, pb: { xs: 2.5, sm: 3.5 } }}>
        <Tabs value={modo} onChange={(_, value: AuthMode) => { setModo(value); setAceitouDocumentos(false); setConfirmarSenha(""); limparMensagens(); }} variant="fullWidth" sx={{ mb: 2.2, borderBottom: 1, borderColor: "divider", "& .MuiTab-root": { minHeight: 48, fontWeight: 750 } }}>
          <Tab value="entrar" label="Entrar" />
          <Tab value="cadastro" label="Criar conta" />
        </Tabs>

        <Button fullWidth variant="outlined" onClick={entrarComGoogle} disabled={carregando} startIcon={<Google sx={{ color: "#4285F4" }} />} sx={{ minHeight: 46, borderColor: "divider", color: "text.primary", borderRadius: 2.5, fontWeight: 700 }}>
          {modo === "cadastro" ? "Criar conta com Google" : "Entrar com Google"}
        </Button>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", my: 2.2 }}>
          <Divider sx={{ flex: 1 }} />
          <Typography variant="caption" color="text.secondary">ou use seu e-mail</Typography>
          <Divider sx={{ flex: 1 }} />
        </Stack>

        <Box component="form" onSubmit={enviarFormulario}>
          <Stack spacing={1.6}>
            {modo === "cadastro" && <TextField label="Nome" value={nome} onChange={(event) => setNome(event.target.value)} autoComplete="name" required fullWidth slotProps={{ input: { startAdornment: <InputAdornment position="start"><PersonOutlineRounded fontSize="small" /></InputAdornment> } }} />}
            <TextField label="E-mail" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required fullWidth slotProps={{ input: { startAdornment: <InputAdornment position="start"><AlternateEmailRounded fontSize="small" /></InputAdornment> } }} />
            <TextField label="Senha" type="password" value={senha} onChange={(event) => setSenha(event.target.value)} autoComplete={modo === "entrar" ? "current-password" : "new-password"} slotProps={{ htmlInput: { minLength: 6 }, input: { startAdornment: <InputAdornment position="start"><LockOutlined fontSize="small" /></InputAdornment> } }} required fullWidth />
            {modo === "entrar" && <FormControlLabel control={<Checkbox checked={lembrarEmail} onChange={(event) => alterarLembrarEmail(event.target.checked)} size="small" />} label="Lembre de mim" sx={{ alignSelf: "flex-start", mt: -.7, mb: -.6, "& .MuiFormControlLabel-label": { fontSize: ".875rem", color: "text.secondary" } }} />}
            {modo === "cadastro" && <TextField label="Confirmar senha" type="password" value={confirmarSenha} onChange={(event) => setConfirmarSenha(event.target.value)} autoComplete="new-password" slotProps={{ htmlInput: { minLength: 6 }, input: { startAdornment: <InputAdornment position="start"><LockOutlined fontSize="small" /></InputAdornment> } }} required fullWidth error={Boolean(erro && senha !== confirmarSenha)} helperText={erro && senha !== confirmarSenha ? "As senhas precisam ser iguais." : " "} />}
            {modo === "cadastro" && <FormControlLabel
              control={<Checkbox checked={aceitouDocumentos} onChange={(event) => { setAceitouDocumentos(event.target.checked); if (event.target.checked) limparMensagens(); }} />}
              label={<Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                Li e aceito os{" "}
                <Button type="button" onClick={(event) => { event.stopPropagation(); setLegalDocument("terms"); }} variant="text" sx={{ minWidth: 0, minHeight: 0, p: 0, mx: .3, borderRadius: 0, color: "primary.main", fontSize: "inherit", fontWeight: 800, textDecoration: "underline", textUnderlineOffset: 3 }}>Termos de Uso</Button>
                e o{" "}
                <Button type="button" onClick={(event) => { event.stopPropagation(); setLegalDocument("privacy"); }} variant="text" sx={{ minWidth: 0, minHeight: 0, p: 0, mx: .3, borderRadius: 0, color: "primary.main", fontSize: "inherit", fontWeight: 800, textDecoration: "underline", textUnderlineOffset: 3 }}>Aviso de Privacidade</Button>.
              </Typography>}
              sx={{ alignItems: "flex-start", mx: 0, "& .MuiCheckbox-root": { pt: 0, mr: .4 }, "& .MuiFormControlLabel-label": { lineHeight: 1.5 } }}
            />}
            {erro && <Typography role="alert" color="error" variant="caption">{erro}</Typography>}
            <Button type="submit" fullWidth variant="contained" disabled={carregando} sx={{ minHeight: 46, borderRadius: 2.5, fontWeight: 800 }}>
              {carregando ? <CircularProgress size={22} color="inherit" /> : modo === "entrar" ? "Entrar" : "Criar minha conta"}
            </Button>
          </Stack>
        </Box>
        {modo === "cadastro" && <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2, textAlign: "center", lineHeight: 1.5 }}>O aceite será registrado com a versão dos documentos e a data do cadastro.</Typography>}
      </DialogContent>
    </Dialog>
    <LegalDocumentDialog open={Boolean(legalDocument)} document={legalDocument ?? "terms"} onClose={() => setLegalDocument(null)} onDocumentChange={setLegalDocument} />
    </Fragment>
  );
}
