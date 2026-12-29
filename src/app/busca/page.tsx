import { Suspense } from "react";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import SearchResultsView from "@/components/marketplace/search-results-view";

async function SearchResults({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  return <SearchResultsView initialQuery={query} />;
}

function SearchFallback() {
  return <Container maxWidth={false} sx={{ px: { xs: 1.5, sm: 3, md: 4 }, pt: 4 }}>
    <Skeleton width={150} height={24} />
    <Skeleton width="min(520px, 85%)" height={54} sx={{ mb: 3 }} />
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "240px minmax(0, 1fr)" }, gap: 3 }}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: "18px" }}><Skeleton height={36} /><Skeleton height={48} /><Skeleton height={48} /></Paper>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>{Array.from({ length: 6 }, (_, index) => <Paper key={index} variant="outlined" sx={{ p: 1.5, borderRadius: "22px" }}><Skeleton variant="rounded" sx={{ aspectRatio: "1.2 / 1" }} /><Skeleton height={28} /><Skeleton width="60%" /></Paper>)}</Box>
    </Box>
  </Container>;
}

export default function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  return <Suspense fallback={<SearchFallback />}><SearchResults searchParams={searchParams} /></Suspense>;
}
