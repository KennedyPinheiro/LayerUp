export type ProductReview = {
  nome: string;
  data: string;
  avaliacao: number;
  comentario: string;
};

export type Product = {
  id: number;
  nome: string;
  categoria: string;
  preco: number;
  precoDesconto?: number;
  destaqueHome?: boolean;
  imagens?: string[];
  kind: "vaso" | "luminaria" | "organizador" | "suporte" | "chaveiro" | "action_figure" | "luminaria_personalizada" | "kit_natalino";
  tag?: string;
  descricao: string;
  material: string;
  dimensoes: string;
  acabamento: string;
  avaliacao: number;
  quantidadeAvaliacoes: number;
  avaliacoes: ProductReview[];
};

export const produtos: Product[] = [
  {
    id: 101,
    nome: "Chaveiro articulado Pixel",
    categoria: "Acessórios",
    preco: 14.9,
    kind: "chaveiro",
    tag: "Articulado",
    descricao: "Chaveiro impresso em 3D com elos móveis e cores variadas. Uma peça leve para levar no dia a dia.",
    material: "PLA",
    dimensoes: "8 × 3 × 1,5 cm",
    acabamento: "Articulações móveis",
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  },
  {
    id: 102,
    nome: "Action figure Astronauta Lunar",
    categoria: "Colecionáveis",
    preco: 69.9,
    precoDesconto: 59.9,
    kind: "action_figure",
    tag: "Articulado",
    descricao: "Figura original articulada de astronauta, impressa em 3D para coleção e exposição.",
    material: "PLA",
    dimensoes: "15 cm de altura",
    acabamento: "Articulações manuais e detalhes em relevo",
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  },
  {
    id: 103,
    nome: "Luminária personalizada com nome",
    categoria: "Personalizados",
    preco: 119.9,
    kind: "luminaria_personalizada",
    tag: "Personalizada",
    descricao: "Cúpula impressa em 3D com nome ou palavra curta em relevo. O módulo de luz é vendido separadamente.",
    material: "PLA translúcido",
    dimensoes: "18 × 12 × 12 cm",
    acabamento: "Difusor com letras em relevo",
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  },
  {
    id: 104,
    nome: "Kit Natalino Bonecos de Neve",
    categoria: "Natal",
    preco: 54.9,
    precoDesconto: 47.9,
    kind: "kit_natalino",
    tag: "Kit com 3 peças",
    descricao: "Três bonecos de neve impressos em 3D, em tamanhos diferentes e com detalhes coloridos em relevo.",
    material: "PLA",
    dimensoes: "6, 9 e 12 cm de altura",
    acabamento: "Detalhes coloridos em alto-relevo",
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  },
  {
    id: 106,
    nome: "Chaveiro Abóbora Pixel",
    categoria: "Halloween",
    preco: 16.9,
    kind: "chaveiro",
    tag: "Halloween",
    descricao: "Chaveiro temático de Halloween impresso em 3D, com rosto em relevo e cores à escolha.",
    material: "PLA",
    dimensoes: "6 × 5 × 1 cm",
    acabamento: "Rosto em alto-relevo",
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  },
  {
    id: 107,
    nome: "Chaveiros Coração em Duas Partes",
    categoria: "Dia dos Namorados",
    preco: 34.9,
    kind: "chaveiro",
    tag: "Vem em par",
    descricao: "Par de chaveiros impressos em 3D que formam um coração quando unidos. Personalize com iniciais.",
    material: "PLA",
    dimensoes: "Duas peças de 5 × 4 cm",
    acabamento: "Iniciais em relevo",
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  },
  {
    id: 108,
    nome: "Chaveiro Ovo de Páscoa Articulado",
    categoria: "Páscoa",
    preco: 18.9,
    kind: "chaveiro",
    tag: "Páscoa",
    descricao: "Chaveiro articulado em formato de ovo de Páscoa, com cores sazonais e detalhes impressos em 3D.",
    material: "PLA",
    dimensoes: "7 × 4 × 1 cm",
    acabamento: "Detalhes em relevo",
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  },
  {
    id: 105,
    nome: "Suporte de fones Loop",
    categoria: "Acessórios",
    preco: 44.9,
    kind: "suporte",
    tag: "Novo",
    descricao: "Suporte de mesa impresso em 3D para apoiar fones de ouvido e liberar espaço na bancada.",
    material: "PLA",
    dimensoes: "11 × 11 × 23 cm",
    acabamento: "Superfície acetinada",
    avaliacao: 0,
    quantidadeAvaliacoes: 0,
    avaliacoes: [],
  },
];

export function buscarProduto(id: number) {
  return produtos.find((produto) => produto.id === id);
}
