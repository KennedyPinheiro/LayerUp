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
  kind: "vaso" | "luminaria" | "organizador" | "suporte";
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
    id: 1,
    nome: "Vaso orgânico Aura",
    categoria: "Decoração",
    preco: 79.9,
    precoDesconto: 64.9,
    kind: "vaso",
    tag: "-19%",
    descricao: "Um vaso de linhas suaves e textura delicada para trazer um ponto de cor à sua estante, mesa ou aparador. Leve, resistente e feito para combinar com diferentes estilos de ambiente.",
    material: "PLA de origem vegetal",
    dimensoes: "14 × 14 × 16 cm",
    acabamento: "Textura canelada fosca",
    avaliacao: 4.9,
    quantidadeAvaliacoes: 24,
    avaliacoes: [
      { nome: "Marina R.", data: "há 2 semanas", avaliacao: 5, comentario: "O acabamento ficou lindo e o lilás é ainda mais bonito ao vivo. Deu super certo na minha estante." },
      { nome: "Caio M.", data: "há 1 mês", avaliacao: 5, comentario: "Bem feito, firme e chegou no prazo combinado. Vou pedir outro para fazer par." },
      { nome: "Lívia A.", data: "há 2 meses", avaliacao: 4, comentario: "Gostei bastante do formato e do cuidado na entrega. Ficou ótimo com uma plantinha pequena." },
    ],
  },
  {
    id: 2,
    nome: "Luminária Nuvem",
    categoria: "Casa e iluminação",
    preco: 129.9,
    kind: "luminaria",
    tag: "Mais vendido",
    descricao: "Uma luminária compacta com silhueta arredondada e luz aconchegante, pensada para mesas de cabeceira, escritórios e cantinhos de leitura.",
    material: "PLA de alta resistência",
    dimensoes: "18 × 18 × 21 cm",
    acabamento: "Superfície acetinada",
    avaliacao: 4.8,
    quantidadeAvaliacoes: 18,
    avaliacoes: [{ nome: "Breno S.", data: "há 3 semanas", avaliacao: 5, comentario: "A luz fica bem confortável à noite e o desenho chama atenção sem pesar no ambiente." }],
  },
  {
    id: 3,
    nome: "Organizador Modular",
    categoria: "Organização",
    preco: 54.9,
    precoDesconto: 44.9,
    kind: "organizador",
    tag: "-18%",
    descricao: "Organizador versátil para agrupar pequenos objetos e manter a mesa em ordem. O formato modular permite combinar mais de uma peça.",
    material: "PLA de origem vegetal",
    dimensoes: "12 × 12 × 8 cm",
    acabamento: "Textura canelada fosca",
    avaliacao: 4.7,
    quantidadeAvaliacoes: 12,
    avaliacoes: [{ nome: "Joana P.", data: "há 1 semana", avaliacao: 5, comentario: "Cabe bastante coisa e ficou muito bonito na minha mesa de trabalho." }],
  },
  {
    id: 4,
    nome: "Suporte de mesa Arc",
    categoria: "Acessórios",
    preco: 39.9,
    kind: "suporte",
    descricao: "Suporte de mesa com perfil curvo para deixar acessórios pequenos sempre à mão, sem ocupar muito espaço.",
    material: "PLA de alta resistência",
    dimensoes: "10 × 8 × 7 cm",
    acabamento: "Superfície lisa",
    avaliacao: 4.8,
    quantidadeAvaliacoes: 9,
    avaliacoes: [{ nome: "Rafael T.", data: "há 4 dias", avaliacao: 5, comentario: "Pequeno, estável e resolveu a bagunça dos acessórios na mesa." }],
  },
  {
    id: 5,
    nome: "Vaso Mini Nilo",
    categoria: "Decoração",
    preco: 34.9,
    kind: "vaso",
    descricao: "Uma versão compacta para pequenos arranjos, suculentas ou para decorar nichos e prateleiras estreitas.",
    material: "PLA de origem vegetal",
    dimensoes: "9 × 9 × 11 cm",
    acabamento: "Textura canelada fosca",
    avaliacao: 4.6,
    quantidadeAvaliacoes: 7,
    avaliacoes: [{ nome: "Nina C.", data: "há 2 meses", avaliacao: 5, comentario: "É pequeno e delicado, exatamente o que eu precisava para o nicho." }],
  },
  {
    id: 6,
    nome: "Base para fones Loop",
    categoria: "Acessórios",
    preco: 49.9,
    kind: "suporte",
    tag: "Novo",
    descricao: "Base com curvas suaves para apoiar fones de ouvido e manter o espaço de trabalho mais organizado.",
    material: "PLA de alta resistência",
    dimensoes: "11 × 11 × 23 cm",
    acabamento: "Superfície acetinada",
    avaliacao: 4.9,
    quantidadeAvaliacoes: 3,
    avaliacoes: [{ nome: "Davi L.", data: "há 5 dias", avaliacao: 5, comentario: "Ficou firme e o acabamento combina bem com o restante da mesa." }],
  },
  {
    id: 7,
    nome: "Porta-canetas Bloco",
    categoria: "Organização",
    preco: 29.9,
    kind: "organizador",
    descricao: "Porta-canetas geométrico para lápis, canetas e pequenos itens de papelaria. Um básico funcional com visual limpo.",
    material: "PLA de origem vegetal",
    dimensoes: "8 × 8 × 10 cm",
    acabamento: "Textura fosca",
    avaliacao: 4.7,
    quantidadeAvaliacoes: 11,
    avaliacoes: [{ nome: "Paula V.", data: "há 3 semanas", avaliacao: 4, comentario: "Bem útil e ocupa pouco espaço. A cor ficou igual à foto." }],
  },
  {
    id: 8,
    nome: "Luminária Orbital",
    categoria: "Casa e iluminação",
    preco: 149.9,
    kind: "luminaria",
    descricao: "Peça decorativa de presença marcante, com uma forma arredondada que espalha luz suave pelo ambiente.",
    material: "PLA de alta resistência",
    dimensoes: "20 × 20 × 24 cm",
    acabamento: "Superfície acetinada",
    avaliacao: 4.8,
    quantidadeAvaliacoes: 15,
    avaliacoes: [{ nome: "Luiz F.", data: "há 1 mês", avaliacao: 5, comentario: "Vira o destaque da sala quando acende. Muito bem acabada." }],
  },
];

export function buscarProduto(id: number) {
  return produtos.find((produto) => produto.id === id);
}
