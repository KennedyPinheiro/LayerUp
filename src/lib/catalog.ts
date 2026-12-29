import type { Product } from "@/lib/products";

export type ProdutoBanco = {
  id: number;
  vendedor_id: string;
  nome: string;
  categoria: string;
  descricao: string;
  preco: number;
  preco_desconto: number | null;
  quantidade: number;
  cores: string[];
  tipo: Product["kind"];
  etiqueta: string | null;
  material: string;
  dimensoes: string;
  acabamento: string;
  visivel: boolean;
  imagens?: string[] | null;
  destaque_home?: boolean;
};

export type ProdutoGerenciado = Product & {
  vendedorId: string;
  quantidade: number;
  cores: string[];
  visivel: boolean;
};

export function mapearProdutoBanco(row: ProdutoBanco): ProdutoGerenciado {
  return {
    id: Number(row.id),
    vendedorId: row.vendedor_id,
    nome: row.nome,
    categoria: row.categoria,
    descricao: row.descricao ?? "",
    preco: Number(row.preco),
    ...(row.preco_desconto == null ? {} : { precoDesconto: Number(row.preco_desconto) }),
    destaqueHome: Boolean(row.destaque_home),
    quantidade: Number(row.quantidade),
    cores: Array.isArray(row.cores) ? row.cores : [],
    kind: row.tipo,
    imagens: Array.isArray(row.imagens) ? row.imagens : [],
    ...(row.etiqueta ? { tag: row.etiqueta } : {}),
    material: row.material ?? "",
    dimensoes: row.dimensoes ?? "",
    acabamento: row.acabamento ?? "",
    visivel: row.visivel,
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  };
}

export function produtoParaBanco(product: Product & { quantidade: number; cores: string[]; visivel?: boolean }) {
  return {
    nome: product.nome,
    categoria: product.categoria,
    descricao: product.descricao,
    preco: product.preco,
    preco_desconto: product.precoDesconto ?? null,
    destaque_home: product.destaqueHome ?? false,
    quantidade: product.quantidade,
    cores: product.cores,
    tipo: product.kind,
    etiqueta: product.tag ?? null,
    material: product.material,
    dimensoes: product.dimensoes,
    acabamento: product.acabamento,
    imagens: product.imagens ?? [],
    visivel: product.visivel ?? true,
  };
}
