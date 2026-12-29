"use client";

import { useEffect, useState, type FormEvent } from "react";
import StarRounded from "@mui/icons-material/StarRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { Product } from "@/lib/products";
import AuthDialog from "./auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useToast } from "@/components/ui/toast-provider";

export default function ProductReviews({ produto }: { produto: Product }) {
  const [avaliacoes, setAvaliacoes] = useState(produto.avaliacoes);
  const [quantidade, setQuantidade] = useState(produto.quantidadeAvaliacoes);
  const [media, setMedia] = useState(produto.avaliacao);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [nota, setNota] = useState<number | null>(0);
  const [comentario, setComentario] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const [{ data: rows, error }, { data: ownRows }] = await Promise.all([
        supabase.from("avaliacoes_publicas").select("id,produto_id,nota,comentario,criado_em").eq("produto_id", produto.id).order("criado_em", { ascending: false }),
        user ? supabase.from("avaliacoes").select("id").eq("produto_id", produto.id).eq("comprador_id", user.id) : Promise.resolve({ data: [] }),
      ]);
      if (!active || error) return;
      const ownReviewIds = new Set((ownRows ?? []).map((row: { id: number }) => Number(row.id)));
      const mapped = (rows ?? []).map((row: { id: number; nota: number; comentario: string; criado_em: string }) => ({ nome: ownReviewIds.has(Number(row.id)) ? "Você" : "Comprador", data: new Date(row.criado_em).toLocaleDateString("pt-BR"), avaliacao: Number(row.nota), comentario: row.comentario }));
      setAvaliacoes(mapped);
      setQuantidade(mapped.length);
      setMedia(mapped.length ? Number((mapped.reduce((total, review) => total + review.avaliacao, 0) / mapped.length).toFixed(1)) : 0);
    })();
    return () => { active = false; };
  }, [produto.id]);

  const salvarAvaliacao = async () => {
    if (!nota || !comentario.trim()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Não foi possível conectar ao Supabase.");
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const { error: saveError } = await supabase.from("avaliacoes").upsert({ produto_id: produto.id, comprador_id: user.id, nota, comentario: comentario.trim() }, { onConflict: "produto_id,comprador_id" });
    if (saveError) {
      showToast("error", `Não foi possível salvar a avaliação: ${saveError.message}`);
      return;
    }
    const { data: rows, error: readError } = await supabase.from("avaliacoes_publicas").select("id,nota,comentario,criado_em").eq("produto_id", produto.id).order("criado_em", { ascending: false });
    if (readError) {
      showToast("warning", `Avaliação salva, mas não foi possível atualizar a lista: ${readError.message}`);
    } else {
      showToast("success", "Sua avaliação foi enviada.");
    }
      const { data: ownRows } = await supabase.from("avaliacoes").select("id").eq("produto_id", produto.id).eq("comprador_id", user.id);
      const ownReviewIds = new Set((ownRows ?? []).map((row: { id: number }) => Number(row.id)));
      const mapped = (rows ?? []).map((row: { id: number; nota: number; comentario: string; criado_em: string }) => ({ nome: ownReviewIds.has(Number(row.id)) ? "Você" : "Comprador", data: new Date(row.criado_em).toLocaleDateString("pt-BR"), avaliacao: Number(row.nota), comentario: row.comentario }));
    if (mapped.length) {
      setAvaliacoes(mapped);
      setQuantidade(mapped.length);
      setMedia(Number((mapped.reduce((total, review) => total + review.avaliacao, 0) / mapped.length).toFixed(1)));
    }
    setDialogOpen(false);
    setNota(0);
    setComentario("");
  };

  const enviarAvaliacao = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void salvarAvaliacao();
  };

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.2, sm: 3 }, borderRadius: 4, height: "100%" }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: "-.025em" }}>Avaliações</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{quantidade} opiniões de compradores</Typography>
        </Box>
        <Stack direction="row" spacing={.5} sx={{ color: "#d89b22", alignItems: "center" }}>
          <StarRounded />
          <Typography variant="h5" sx={{ fontWeight: 800, color: "text.primary" }}>{media.toFixed(1)}</Typography>
        </Stack>
      </Stack>
      <Stack direction="row" spacing={1.2} sx={{ alignItems: "center", mt: 1.3, mb: 2.4 }}>
        <Rating value={media} precision={0.1} readOnly size="small" />
        <Typography variant="caption" color="text.secondary">Média das avaliações</Typography>
      </Stack>
      <Button fullWidth variant="outlined" onClick={() => setDialogOpen(true)} sx={{ mb: 2, borderColor: "divider", borderRadius: 2.7 }}>Avaliar produto</Button>
      <Divider />
      <Stack divider={<Divider flexItem />}>
        {avaliacoes.map((avaliacao, index) => (
          <Box key={`${avaliacao.nome}-${avaliacao.data}-${index}`} sx={{ py: 2 }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 750 }}>{avaliacao.nome}</Typography>
                <Typography variant="caption" color="text.secondary">{avaliacao.data}</Typography>
              </Box>
              <Rating value={avaliacao.avaliacao} readOnly size="small" />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, lineHeight: 1.65 }}>{avaliacao.comentario}</Typography>
          </Box>
        ))}
      </Stack>
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={enviarAvaliacao}>
          <DialogTitle sx={{ fontWeight: 800 }}>Avalie este produto</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.3 }}>Sua opinião ajuda outros compradores a escolher.</Typography>
            <Rating value={nota} onChange={(_, value) => setNota(value)} size="large" aria-label="Sua nota para o produto" />
            <TextField label="Conte como foi sua experiência" value={comentario} onChange={(event) => setComentario(event.target.value)} multiline minRows={3} required fullWidth sx={{ mt: 2 }} />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDialogOpen(false)} color="inherit">Cancelar</Button>
            <Button type="submit" variant="contained" disabled={!nota || !comentario.trim()}>Enviar avaliação</Button>
          </DialogActions>
        </Box>
      </Dialog>
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={() => { setAuthOpen(false); void salvarAvaliacao(); }} description="Entre ou crie sua conta para registrar sua avaliação." />
    </Paper>
  );
}
