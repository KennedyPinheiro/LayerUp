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

const SAVED_REVIEWS_KEY = "layerup-avaliacoes";

export default function ProductReviews({ produto }: { produto: Product }) {
  const [avaliacoes, setAvaliacoes] = useState(produto.avaliacoes);
  const [quantidade, setQuantidade] = useState(produto.quantidadeAvaliacoes);
  const [media, setMedia] = useState(produto.avaliacao);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [nota, setNota] = useState<number | null>(0);
  const [comentario, setComentario] = useState("");

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(SAVED_REVIEWS_KEY) ?? "[]");
      if (Array.isArray(saved)) {
        const ownReviews = saved.filter((item) => item && item.productId === produto.id && typeof item.rating === "number" && typeof item.comment === "string");
        if (ownReviews.length) {
          setAvaliacoes((current) => [
            ...ownReviews.map((item) => ({ nome: "Você", data: item.date || "agora", avaliacao: item.rating, comentario: item.comment })),
            ...current.filter((review) => review.nome !== "Você"),
          ]);
        }
      }
    } catch {
      localStorage.removeItem(SAVED_REVIEWS_KEY);
    }
  }, [produto.id]);

  const enviarAvaliacao = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!nota || !comentario.trim()) return;

    setMedia(Number(((media * quantidade + nota) / (quantidade + 1)).toFixed(1)));
    setQuantidade((atual) => atual + 1);
    setAvaliacoes((atuais) => [{ nome: "Você", data: "agora", avaliacao: nota, comentario: comentario.trim() }, ...atuais]);
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(SAVED_REVIEWS_KEY) ?? "[]");
      const current = Array.isArray(saved) ? saved.filter((item) => item && typeof item.productId === "number") : [];
      localStorage.setItem(SAVED_REVIEWS_KEY, JSON.stringify([{ productId: produto.id, rating: nota, comment: comentario.trim(), date: "agora" }, ...current.filter((item) => item.productId !== produto.id),]));
    } catch {
      localStorage.setItem(SAVED_REVIEWS_KEY, JSON.stringify([{ productId: produto.id, rating: nota, comment: comentario.trim(), date: "agora" }]));
    }
    setDialogOpen(false);
    setNota(0);
    setComentario("");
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
                <Typography variant="body2" fontWeight={750}>{avaliacao.nome}</Typography>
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
    </Paper>
  );
}
