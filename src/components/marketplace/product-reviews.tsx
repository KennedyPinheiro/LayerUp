"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import AddPhotoAlternateOutlined from "@mui/icons-material/AddPhotoAlternateOutlined";
import ImageOutlined from "@mui/icons-material/ImageOutlined";
import MovieOutlined from "@mui/icons-material/MovieOutlined";
import StarRounded from "@mui/icons-material/StarRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { Product } from "@/lib/products";
import AuthDialog from "./auth-dialog";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useToast } from "@/components/ui/toast-provider";
import { urlImagemProduto } from "@/lib/product-images";

const REVIEW_BUCKET = "avaliacoes";
const MAX_MEDIA_FILES = 4;
const MAX_MEDIA_BYTES = 25 * 1024 * 1024;

type PublicReview = { id: number; produto_id: number; nota: number; comentario: string; anonima?: boolean; midias?: string[] | null; variante?: string | null; criado_em: string };
type ReviewItem = { nome: string; data: string; avaliacao: number; comentario: string; midias: string[]; variante: string | null };
const reviewIntentKey = (productId: number) => `layerup-review-pendente:${productId}`;

function publicMediaUrl(path: string) {
  const supabase = getSupabaseBrowserClient();
  return supabase?.storage.from(REVIEW_BUCKET).getPublicUrl(path).data.publicUrl ?? "";
}

export default function ProductReviews({ produto }: { produto: Product }) {
  const [avaliacoes, setAvaliacoes] = useState<ReviewItem[]>([]);
  const [quantidade, setQuantidade] = useState(produto.quantidadeAvaliacoes);
  const [media, setMedia] = useState(produto.avaliacao);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [nota, setNota] = useState<number | null>(0);
  const [comentario, setComentario] = useState("");
  const [variante, setVariante] = useState("");
  const [variantesCompradas, setVariantesCompradas] = useState<string[]>([]);
  const [anonima, setAnonima] = useState(true);
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const { showToast } = useToast();

  const carregarAvaliacoes = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    const [{ data: rows, error }, { data: ownRows }] = await Promise.all([
      supabase.from("avaliacoes_publicas").select("id,produto_id,nota,comentario,anonima,midias,variante,criado_em").eq("produto_id", produto.id).order("criado_em", { ascending: false }),
      user ? supabase.from("avaliacoes").select("id,variante").eq("produto_id", produto.id).eq("comprador_id", user.id) : Promise.resolve({ data: [] }),
    ]);
    if (error) return;
    if (user) {
      const { data: orders } = await supabase.from("pedidos").select("id").eq("comprador_id", user.id).in("status", ["aceito", "em_producao", "concluido"]);
      const orderIds = (orders ?? []).map((order: { id: string }) => order.id);
      if (orderIds.length) {
        const { data: purchasedItems } = await supabase.from("itens_pedido").select("cor,nome_produto").eq("produto_id", produto.id).in("pedido_id", orderIds);
        const options = new Set<string>();
        for (const item of (purchasedItems ?? []) as { cor: string; nome_produto: string }[]) {
          if (item.cor?.trim()) options.add(`Cor: ${item.cor.trim()}`);
          if (item.nome_produto?.trim()) options.add(`Modelo: ${item.nome_produto.trim()}`);
        }
        setVariantesCompradas([...options]);
      } else {
        setVariantesCompradas([]);
      }
    } else {
      setVariantesCompradas([]);
    }
    const ownReviewIds = new Set((ownRows ?? []).map((row: { id: number }) => Number(row.id)));
    const ownVariant = (ownRows ?? []).find((row: { id: number }) => ownReviewIds.has(Number(row.id))) as { variante?: string | null } | undefined;
    setVariante(ownVariant?.variante ?? "");
    const mapped = ((rows ?? []) as PublicReview[]).map((row) => ({
      nome: row.anonima ? "Anônimo" : ownReviewIds.has(Number(row.id)) ? "Você" : "Comprador",
      data: new Date(row.criado_em).toLocaleDateString("pt-BR"),
      avaliacao: Number(row.nota),
      comentario: row.comentario,
      midias: Array.isArray(row.midias) ? row.midias.filter((path): path is string => typeof path === "string") : [],
      variante: row.variante ?? null,
    }));
    setAvaliacoes(mapped);
    setQuantidade(mapped.length);
    setMedia(mapped.length ? Number((mapped.reduce((total, review) => total + review.avaliacao, 0) / mapped.length).toFixed(1)) : 0);
  }, [produto.id]);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const pending = sessionStorage.getItem(reviewIntentKey(produto.id));
      if (pending && user && active) {
        sessionStorage.removeItem(reviewIntentKey(produto.id));
        setDialogOpen(true);
      } else if (pending && !user && active) {
        setAuthOpen(true);
      }
      await carregarAvaliacoes();
    })();
    return () => { active = false; };
  }, [carregarAvaliacoes, produto.id]);

  const iniciarAvaliacao = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Não foi possível conectar ao Supabase.");
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await carregarAvaliacoes();
      setDialogOpen(true);
      return;
    }
    sessionStorage.setItem(reviewIntentKey(produto.id), "1");
    setAuthOpen(true);
  };

  const adicionarArquivos = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    const remaining = Math.max(0, MAX_MEDIA_FILES - arquivos.length);
    const accepted: File[] = [];
    for (const file of selected.slice(0, remaining)) {
      const allowed = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"].includes(file.type);
      if (!allowed || file.size > MAX_MEDIA_BYTES) {
        showToast("error", `${file.name}: use JPG, PNG, WebP, MP4 ou WebM de até 25 MB.`);
        continue;
      }
      accepted.push(file);
    }
    if (selected.length > remaining) showToast("warning", `Você pode anexar até ${MAX_MEDIA_FILES} arquivos.`);
    setArquivos((current) => [...current, ...accepted]);
  };

  const salvarAvaliacao = async () => {
    if (!nota || !comentario.trim()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      showToast("error", "Não foi possível conectar ao Supabase.");
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setDialogOpen(false);
      setAuthOpen(true);
      return;
    }

    setSaving(true);
    const { data: previous } = await supabase.from("avaliacoes").select("midias").eq("produto_id", produto.id).eq("comprador_id", user.id).maybeSingle();
    const uploadedPaths: string[] = [];
    try {
      for (const file of arquivos) {
        const extension = file.name.split(".").pop()?.toLowerCase() || (file.type === "video/mp4" ? "mp4" : "jpg");
        const path = `${user.id}/${produto.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from(REVIEW_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
      }

      const { error: saveError } = await supabase.from("avaliacoes").upsert({
        produto_id: produto.id,
        comprador_id: user.id,
        nota,
        comentario: comentario.trim(),
        anonima,
        midias: uploadedPaths,
        variante: variante || null,
      }, { onConflict: "produto_id,comprador_id" });
      if (saveError) throw saveError;

      const previousPaths = Array.isArray(previous?.midias) ? previous.midias.filter((path): path is string => typeof path === "string") : [];
      if (previousPaths.length) {
        const { error: removeError } = await supabase.storage.from(REVIEW_BUCKET).remove(previousPaths);
        if (removeError) showToast("warning", `Avaliação salva, mas alguns anexos antigos não foram removidos: ${removeError.message}`);
      }
      showToast("success", "Sua avaliação foi enviada.");
      setDialogOpen(false);
      setNota(0);
      setComentario("");
      setVariante("");
      setAnonima(true);
      setArquivos([]);
      await carregarAvaliacoes();
    } catch (error) {
      if (uploadedPaths.length) await supabase.storage.from(REVIEW_BUCKET).remove(uploadedPaths);
      showToast("error", `Não foi possível salvar a avaliação: ${error instanceof Error ? error.message : "tente novamente."}`);
    } finally {
      setSaving(false);
    }
  };

  const enviarAvaliacao = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void salvarAvaliacao();
  };

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2.75, height: "100%" }}>
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "stretch", sm: "flex-start" }, gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".1em" }}>Opinião de quem comprou</Typography>
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: "-.025em", overflowWrap: "anywhere" }}>{produto.nome}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: .35 }}>{quantidade} {quantidade === 1 ? "avaliação" : "avaliações"}</Typography>
        </Box>
        <Stack direction="row" spacing={.5} sx={{ color: "#d89b22", alignItems: "center", alignSelf: { xs: "flex-start", sm: "auto" } }}>
          <StarRounded />
          <Typography variant="h5" sx={{ fontWeight: 800, color: "text.primary" }}>{media.toFixed(1)}</Typography>
        </Stack>
      </Stack>
      <Stack direction="row" spacing={1.2} sx={{ alignItems: "center", mt: 1.3, mb: 2.2 }}>
        <Rating value={media} precision={0.1} readOnly size="small" />
        <Typography variant="caption" color="text.secondary">Média das avaliações</Typography>
      </Stack>
      <Button fullWidth variant="contained" onClick={() => void iniciarAvaliacao()} sx={{ mb: 2, borderRadius: 2, minHeight: 44 }}>Avaliar produto</Button>
      <Divider />
      <Stack divider={<Divider flexItem />}>
        {avaliacoes.map((avaliacao, index) => (
          <Box key={`${avaliacao.nome}-${avaliacao.data}-${index}`} sx={{ py: 2, minWidth: 0 }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 750 }}>{avaliacao.nome}</Typography>
                <Typography variant="caption" color="text.secondary">{avaliacao.data}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: .25, overflowWrap: "anywhere" }}>
              {avaliacao.variante?.startsWith("Modelo: ") ? avaliacao.variante : `Modelo: ${produto.nome}${avaliacao.variante ? ` · ${avaliacao.variante}` : ""}`}
            </Typography>
              </Box>
              <Rating value={avaliacao.avaliacao} readOnly size="small" />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, lineHeight: 1.65, overflowWrap: "anywhere" }}>{avaliacao.comentario}</Typography>
            {avaliacao.midias.length > 0 && <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" }, gap: .8, mt: 1.3 }}>
              {avaliacao.midias.map((path) => {
                const src = publicMediaUrl(path);
                const isVideo = /\.(mp4|webm)$/i.test(path);
                return isVideo
                  ? <Box key={path} component="video" src={src} controls playsInline preload="metadata" aria-label={`Vídeo da avaliação de ${produto.nome}`} sx={{ width: "100%", maxHeight: 220, aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 1.8, bgcolor: "action.hover" }} />
                  : <Box key={path} component="a" href={src} target="_blank" rel="noreferrer" aria-label={`Abrir imagem da avaliação de ${produto.nome}`}><Box component="img" src={src} alt={`Imagem da avaliação de ${produto.nome}`} loading="lazy" sx={{ display: "block", width: "100%", maxHeight: 220, aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 1.8, bgcolor: "action.hover" }} /></Box>;
              })}
            </Box>}
          </Box>
        ))}
      </Stack>

      <Dialog open={dialogOpen} onClose={() => { if (!saving) setDialogOpen(false); }} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { borderRadius: { xs: 3, sm: 3.5 }, mx: { xs: 1, sm: 2 } } } }}>
        <Box component="form" onSubmit={enviarAvaliacao}>
          <DialogTitle component="div" sx={{ pb: 1.1 }}>
            <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: ".1em" }}>AVALIAÇÃO DO PRODUTO</Typography>
            <Typography variant="h5" sx={{ mt: .2, fontWeight: 820, letterSpacing: "-.035em", overflowWrap: "anywhere" }}>{produto.nome}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: .6 }}>Sua opinião ajuda outros compradores a escolher.</Typography>
          </DialogTitle>
          <DialogContent sx={{ pt: 1.2 }}>
            <Paper variant="outlined" sx={{ display: "flex", alignItems: "center", gap: 1.3, p: 1.2, borderRadius: 2.5, mb: 2.2 }}>
              {produto.imagens?.[0] ? <Box component="img" src={urlImagemProduto(produto.imagens[0])} alt="" sx={{ width: 58, height: 58, objectFit: "cover", borderRadius: 1.7, flexShrink: 0 }} /> : <Box sx={{ width: 58, height: 58, borderRadius: 1.7, bgcolor: "action.hover", display: "grid", placeItems: "center", color: "primary.main", flexShrink: 0 }}><StarRounded /></Box>}
              <Box sx={{ minWidth: 0 }}><Typography variant="caption" color="text.secondary">{produto.categoria}</Typography><Typography variant="body2" sx={{ fontWeight: 750, overflowWrap: "anywhere" }}>{produto.nome}</Typography></Box>
            </Paper>
            <Stack spacing={2.2}>
              <Box><Typography variant="body2" sx={{ mb: .7, fontWeight: 750 }}>Sua nota</Typography><Rating value={nota} onChange={(_, value) => setNota(value)} size="large" aria-label={`Sua nota para ${produto.nome}`} /></Box>
              {variantesCompradas.length > 0 && <TextField select label="Cor ou modelo comprado (opcional)" value={variante} onChange={(event) => setVariante(event.target.value)} fullWidth>
                <MenuItem value="">Não informar</MenuItem>
                {variantesCompradas.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
              </TextField>}
              <TextField label="Conte como foi sua experiência" value={comentario} onChange={(event) => setComentario(event.target.value)} multiline minRows={3} maxRows={8} required fullWidth />
              <Box>
                <Typography variant="body2" sx={{ mb: .8, fontWeight: 750 }}>Fotos e vídeos</Typography>
                <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                  <Button component="label" variant="outlined" disabled={arquivos.length >= MAX_MEDIA_FILES || saving} startIcon={<AddPhotoAlternateOutlined />} sx={{ borderRadius: 2, minHeight: 42 }}>
                    Anexar arquivos<input hidden type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" multiple onChange={adicionarArquivos} />
                  </Button>
                  <Typography variant="caption" color="text.secondary">Até {MAX_MEDIA_FILES} arquivos · 25 MB cada</Typography>
                </Stack>
                {arquivos.length > 0 && <Stack spacing={.6} sx={{ mt: 1.2 }}>
                  {arquivos.map((file, index) => <Paper key={`${file.name}-${index}`} variant="outlined" sx={{ display: "flex", alignItems: "center", gap: 1, p: .8, borderRadius: 1.8 }}>
                    {file.type.startsWith("video/") ? <MovieOutlined color="primary" fontSize="small" /> : <ImageOutlined color="primary" fontSize="small" />}
                    <Typography variant="caption" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</Typography>
                    <Button size="small" color="inherit" disabled={saving} onClick={() => setArquivos((current) => current.filter((_, currentIndex) => currentIndex !== index))}>Remover</Button>
                  </Paper>)}
                </Stack>}
              </Box>
              <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: "action.hover" }}>
                <FormControlLabel control={<Checkbox checked={anonima} onChange={(event) => setAnonima(event.target.checked)} />} label={<Typography variant="body2" sx={{ fontWeight: 700 }}>Publicar como anônimo</Typography>} />
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", pl: 4.6 }}>Seu nome e e-mail não aparecem na avaliação.</Typography>
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2.5, sm: 3 }, pb: 2.5, gap: .8, flexWrap: "wrap" }}>
            <Button onClick={() => setDialogOpen(false)} color="inherit" disabled={saving}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={!nota || !comentario.trim() || saving}>{saving ? "Enviando…" : "Enviar avaliação"}</Button>
          </DialogActions>
        </Box>
      </Dialog>
      <AuthDialog open={authOpen} onClose={() => { setAuthOpen(false); sessionStorage.removeItem(reviewIntentKey(produto.id)); }} onAuthenticated={() => { setAuthOpen(false); sessionStorage.removeItem(reviewIntentKey(produto.id)); void carregarAvaliacoes(); setDialogOpen(true); }} description="Entre para avaliar este produto. Você poderá publicar sua opinião anonimamente." />
    </Paper>
  );
}
