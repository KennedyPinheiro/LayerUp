import { Suspense } from "react";
import ProductDetailRoute from "@/components/marketplace/product-detail-route";
import { buscarProduto, produtos } from "@/lib/products";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export function generateStaticParams() {
  return produtos.map((produto) => ({ id: String(produto.id) }));
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ProductLoading />}>
      <ProductPageContent params={params} />
    </Suspense>
  );
}

async function ProductPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const productId = Number(id);
  const produto = Number.isInteger(productId) ? buscarProduto(productId) : undefined;
  return <ProductDetailRoute id={productId} initialProduct={produto} />;
}

function ProductLoading() {
  return (
    <Box sx={{ minHeight: "60vh", display: "grid", placeItems: "center", bgcolor: "background.default" }}>
      <Stack direction="row" spacing={1.2} sx={{ alignItems: "center", color: "text.secondary" }}>
        <CircularProgress size={20} />
        <Typography variant="body2">Carregando produto...</Typography>
      </Stack>
    </Box>
  );
}
