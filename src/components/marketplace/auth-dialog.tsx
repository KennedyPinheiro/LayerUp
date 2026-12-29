"use client";

import { useEffect, useState, type FormEvent } from "react";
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

type AuthDialogProps = { open: boolean; onClose: () => void; onAuthenticated?: () => void; description?: string };
type AuthMode = "entrar" | "cadastro";
const REMEMBERED_EMAIL_KEY = "layerup-ultimo-email-login";

export default function AuthDialog({ open, onClose, onAuthenticated, description }: AuthDialogProps) {
  const router = useRouter();
  const { mode } = useThemeMode();
  const { showToast } = useToast();
  const [modo, setModo] = useState<AuthMode>("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [lembrarEmail, setLembrarEmail] = useState(false);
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
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Configure as variáveis do Supabase para ativar o login.");
      return;
    }

    setCarregando(true);
    const next = `${window.location.pathname}${window.location.search}`;
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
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
            data: { nome: nome.trim(), tipo_perfil: "comprador" },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(window.location.pathname + window.location.search)}`,
          },
        });

    setCarregando(false);
    if (result.error) {
      const message = result.error.message.toLowerCase().includes("invalid login credentials")
        ? "E-mail ou senha incorretos. Confira os dados e tente novamente."
        : result.error.message;
      setErro("");
      showToast("error", message);
      return;
    }

    if (modo === "cadastro" && !result.data.session) {
      showToast("success", "Conta criada. Confira seu e-mail para confirmar o cadastro.");
      return;
    }

    onAuthenticated?.();
    onClose();
    router.refresh();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" slotProps={{ paper: { sx: { borderRadius: 4, overflow: "hidden" } } }}>
      <Box sx={{ px: { xs: 2.5, sm: 3.5 }, pt: 3, pb: 2.2, textAlign: "center", background: (theme) => theme.palette.mode === "light" ? "linear-gradient(135deg, #f2edff, #fff)" : "linear-gradient(135deg, #302544, #1b191f)" }}>
        <Box sx={{ position: "relative", width: 200, height: 46, mx: "auto", mb: 1.2, borderRadius: 2, overflow: "hidden" }}>
          <Box component="img" src={mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"} alt="LayerUp" sx={{ position: "absolute", width: 220, maxWidth: "none", height: "auto", left: -12, top: -11, mixBlendMode: mode === "light" ? "multiply" : "normal" }} />
        </Box>
        <Typography variant="h5" sx={{ fontWeight: 820, letterSpacing: "-.04em" }}>Acesse sua conta</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: .6 }}>{description ?? "Entre para acompanhar seus pedidos e salvar seus produtos."}</Typography>
      </Box>

      <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pt: 0, pb: 3 }}>
        <Tabs value={modo} onChange={(_, value: AuthMode) => { setModo(value); setConfirmarSenha(""); limparMensagens(); }} variant="fullWidth" sx={{ mb: 2.2, borderBottom: 1, borderColor: "divider", "& .MuiTab-root": { minHeight: 48, fontWeight: 750 } }}>
          <Tab value="entrar" label="Entrar" />
          <Tab value="cadastro" label="Criar conta" />
        </Tabs>

        <Button fullWidth variant="outlined" onClick={entrarComGoogle} disabled={carregando} startIcon={<Google sx={{ color: "#4285F4" }} />} sx={{ minHeight: 46, borderColor: "divider", color: "text.primary", borderRadius: 2.5, fontWeight: 700 }}>
          Continuar com Google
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
            {modo === "entrar" && <FormControlLabel control={<Checkbox checked={lembrarEmail} onChange={(event) => alterarLembrarEmail(event.target.checked)} size="small" />} label="Lembrar meu e-mail" sx={{ alignSelf: "flex-start", mt: -.7, mb: -.6, "& .MuiFormControlLabel-label": { fontSize: ".875rem", color: "text.secondary" } }} />}
            <TextField label="Senha" type="password" value={senha} onChange={(event) => setSenha(event.target.value)} autoComplete={modo === "entrar" ? "current-password" : "new-password"} slotProps={{ htmlInput: { minLength: 6 }, input: { startAdornment: <InputAdornment position="start"><LockOutlined fontSize="small" /></InputAdornment> } }} required fullWidth />
            {modo === "cadastro" && <TextField label="Confirmar senha" type="password" value={confirmarSenha} onChange={(event) => setConfirmarSenha(event.target.value)} autoComplete="new-password" slotProps={{ htmlInput: { minLength: 6 }, input: { startAdornment: <InputAdornment position="start"><LockOutlined fontSize="small" /></InputAdornment> } }} required fullWidth error={Boolean(erro && senha !== confirmarSenha)} helperText={erro && senha !== confirmarSenha ? "As senhas precisam ser iguais." : " "} />}
            <Button type="submit" fullWidth variant="contained" disabled={carregando} sx={{ minHeight: 46, borderRadius: 2.5, fontWeight: 800 }}>
              {carregando ? <CircularProgress size={22} color="inherit" /> : modo === "entrar" ? "Entrar" : "Criar minha conta"}
            </Button>
          </Stack>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2, textAlign: "center", lineHeight: 1.5 }}>
          Ao continuar, você poderá acompanhar seus pedidos e conversar sobre encomendas personalizadas.
        </Typography>
      </DialogContent>
    </Dialog>
  );
}
