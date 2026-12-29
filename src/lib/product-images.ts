export const PRODUCT_IMAGES_BUCKET = "imagens-produtos";

export function urlImagemProduto(path: string) {
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return path;
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return `${baseUrl.replace(/\/$/, "")}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${encodedPath}`;
}
