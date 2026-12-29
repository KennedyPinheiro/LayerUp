import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const filename of [".env.local", ".env"]) {
  if (!existsSync(filename)) continue;
  for (const rawLine of readFileSync(filename, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match || process.env[match[1]]) continue;
    let value = match[2].trim();
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const configuredAdminEmail = process.env.LAYERUP_ADMIN_EMAIL?.trim().toLowerCase();

const products = [
  { nome: "Chaveiro articulado Pixel", categoria: "Acessórios", descricao: "Chaveiro articulado impresso em 3D, com elos móveis e cores variadas. Modelo original da LayerUp.", preco: 14.9, preco_desconto: null, quantidade: 24, cores: ["Roxo", "Azul", "Preto", "Branco"], tipo: "chaveiro", etiqueta: "Articulado", material: "PLA", dimensoes: "8 × 3 × 1,5 cm", acabamento: "Peça leve com articulações móveis" },
  { nome: "Chaveiro com inicial personalizada", categoria: "Presentes", descricao: "Chaveiro impresso em 3D com inicial em alto-relevo. Escolha a cor disponível e combine a letra com a loja.", preco: 18.9, preco_desconto: null, quantidade: 18, cores: ["Lilás", "Rosa", "Preto", "Branco"], tipo: "chaveiro", etiqueta: "Personalizável", material: "PLA", dimensoes: "6 × 4 × 0,8 cm", acabamento: "Inicial em alto-relevo" },
  { nome: "Action figure Astronauta Lunar", categoria: "Colecionáveis", descricao: "Figura articulada original de astronauta, impressa em 3D para coleção e exposição. Não acompanha acessórios eletrônicos.", preco: 69.9, preco_desconto: 59.9, quantidade: 8, cores: ["Branco", "Prata", "Roxo"], tipo: "action_figure", etiqueta: "Articulado", material: "PLA", dimensoes: "15 cm de altura", acabamento: "Articulações manuais e detalhes em relevo" },
  { nome: "Action figure Robô Explorador", categoria: "Colecionáveis", descricao: "Robô explorador de design original, com braços e pernas articulados, impresso em 3D em partes montadas.", preco: 74.9, preco_desconto: null, quantidade: 6, cores: ["Grafite", "Azul", "Laranja"], tipo: "action_figure", etiqueta: "Design original", material: "PLA", dimensoes: "16 cm de altura", acabamento: "Textura geométrica fosca" },
  { nome: "Luminária personalizada com nome", categoria: "Personalizados", descricao: "Cúpula impressa em 3D com nome ou palavra curta em relevo. O módulo de luz é vendido separadamente; confirme a personalização antes da produção.", preco: 119.9, preco_desconto: null, quantidade: 5, cores: ["Branco quente", "Lilás", "Rosa", "Azul"], tipo: "luminaria_personalizada", etiqueta: "Personalizada", material: "PLA translúcido", dimensoes: "18 × 12 × 12 cm", acabamento: "Difusor com letras em relevo" },
  { nome: "Kit Natalino Bonecos de Neve", categoria: "Natal", descricao: "Conjunto com três bonecos de neve decorativos impressos em 3D, em tamanhos diferentes, para enfeitar mesa, estante ou aparador.", preco: 54.9, preco_desconto: 47.9, quantidade: 16, cores: ["Branco", "Branco e vermelho", "Branco e verde"], tipo: "kit_natalino", etiqueta: "Kit com 3 peças", material: "PLA", dimensoes: "6, 9 e 12 cm de altura", acabamento: "Detalhes coloridos em alto-relevo" },
  { nome: "Chaveiro Abóbora Pixel", categoria: "Halloween", descricao: "Chaveiro temático de Halloween impresso em 3D, com rosto em relevo e cores à escolha.", preco: 16.9, preco_desconto: null, quantidade: 20, cores: ["Laranja", "Roxo", "Preto"], tipo: "chaveiro", etiqueta: "Halloween", material: "PLA", dimensoes: "6 × 5 × 1 cm", acabamento: "Rosto em alto-relevo" },
  { nome: "Chaveiros Coração em Duas Partes", categoria: "Dia dos Namorados", descricao: "Par de chaveiros impressos em 3D que formam um coração quando unidos. Personalize com iniciais.", preco: 34.9, preco_desconto: null, quantidade: 12, cores: ["Rosa", "Vermelho", "Lilás"], tipo: "chaveiro", etiqueta: "Vem em par", material: "PLA", dimensoes: "Duas peças de 5 × 4 cm", acabamento: "Iniciais em relevo" },
  { nome: "Lembrança personalizada para mães", categoria: "Dia das Mães", descricao: "Peça impressa em 3D com nome ou mensagem curta para presentear no Dia das Mães.", preco: 39.9, preco_desconto: null, quantidade: 15, cores: ["Lilás", "Rosa", "Branco"], tipo: "luminaria_personalizada", etiqueta: "Personalizável", material: "PLA", dimensoes: "12 × 8 × 2 cm", acabamento: "Mensagem em relevo" },
  { nome: "Chaveiro Ovo de Páscoa Articulado", categoria: "Páscoa", descricao: "Chaveiro articulado em formato de ovo de Páscoa, com cores sazonais e detalhes impressos em 3D.", preco: 18.9, preco_desconto: null, quantidade: 18, cores: ["Lilás", "Amarelo", "Rosa", "Verde"], tipo: "chaveiro", etiqueta: "Páscoa", material: "PLA", dimensoes: "7 × 4 × 1 cm", acabamento: "Detalhes em relevo" },
  { nome: "Chaveiro personalizado para pais", categoria: "Dia dos Pais", descricao: "Chaveiro impresso em 3D com nome ou iniciais, feito para um presente personalizado no Dia dos Pais.", preco: 19.9, preco_desconto: null, quantidade: 15, cores: ["Preto", "Azul", "Grafite"], tipo: "chaveiro", etiqueta: "Personalizável", material: "PLA", dimensoes: "6 × 4 × 0,8 cm", acabamento: "Iniciais em alto-relevo" },
  { nome: "Lembrancinha impressa para aniversário", categoria: "Aniversário", descricao: "Peça impressa em 3D para lembrancinhas de aniversário; tema, nome e cores podem ser combinados com a loja.", preco: 12.9, preco_desconto: null, quantidade: 30, cores: ["Lilás", "Azul", "Rosa", "Amarelo"], tipo: "chaveiro", etiqueta: "Personalizável", material: "PLA", dimensoes: "A combinar", acabamento: "A combinar" },
  { nome: "Lembrança de formatura personalizada", categoria: "Formatura", descricao: "Mini lembrança impressa em 3D com curso, nome ou ano da turma para comemorar a formatura.", preco: 24.9, preco_desconto: null, quantidade: 20, cores: ["Preto", "Dourado", "Lilás"], tipo: "chaveiro", etiqueta: "Personalizável", material: "PLA", dimensoes: "7 × 4 × 1 cm", acabamento: "Texto em relevo" },
  { nome: "Suporte de fones Loop", categoria: "Acessórios", descricao: "Suporte de mesa impresso em 3D para organizar fones de ouvido e liberar espaço na bancada.", preco: 44.9, preco_desconto: null, quantidade: 9, cores: ["Preto", "Branco", "Azul"], tipo: "suporte", etiqueta: "Novo", material: "PLA", dimensoes: "11 × 11 × 23 cm", acabamento: "Superfície acetinada" },
  { nome: "Action figure Guardião Mecânico", categoria: "Colecionáveis", descricao: "Miniatura articulada de personagem mecânico original da LayerUp, impressa em 3D para exposição e brincadeira.", preco: 62.9, preco_desconto: null, quantidade: 10, cores: ["Roxo", "Grafite", "Verde"], tipo: "action_figure", etiqueta: null, material: "PLA", dimensoes: "13 cm de altura", acabamento: "Detalhes mecânicos em relevo" },
];

if (!url || !serviceRoleKey) {
  console.error("Configure NEXT_PUBLIC_SUPABASE_URL e a chave Secret do projeto em SUPABASE_SERVICE_ROLE_KEY no .env.local.");
  process.exitCode = 1;
} else {
  const supabase = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  let seller;
  let page = 1;
  while (!seller) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      console.error(`Não foi possível consultar as contas do Auth: ${error.message}`);
      process.exitCode = 1;
      break;
    }
    const users = data.users;
    seller = configuredAdminEmail
      ? users.find((user) => user.email?.trim().toLowerCase() === configuredAdminEmail && user.app_metadata?.tipo_perfil === "admin")
      : users.find((user) => ["admin", "vendedor"].includes(String(user.app_metadata?.tipo_perfil)));
    if (seller || users.length < 1000) break;
    page += 1;
  }

  if (!process.exitCode && !seller) {
    console.error("Não encontramos uma conta Admin autorizada. Rode npm run seed:admin primeiro ou configure LAYERUP_ADMIN_EMAIL.");
    process.exitCode = 1;
  }

  if (!process.exitCode && seller) {
    const { error: hideError } = await supabase.from("produtos")
      .update({ visivel: false, atualizado_em: new Date().toISOString() })
      .in("categoria", ["Decoração", "Casa e iluminação", "Organização"])
      .neq("tipo", "luminaria_personalizada");
    if (hideError) {
      console.error(`Falha ao retirar produtos de casa e decoração do catálogo: ${hideError.message}`);
      process.exitCode = 1;
    }
    let inserted = 0;
    let updated = 0;
    for (const product of products) {
      const { data: existingRows, error: lookupError } = await supabase.from("produtos").select("id").eq("nome", product.nome).limit(1);
      const existing = existingRows?.[0];
      if (lookupError) {
        console.error(`Falha ao consultar o produto ${product.nome}: ${lookupError.message}`);
        process.exitCode = 1;
        break;
      }
      if (existing) {
        const { error } = await supabase.from("produtos").update({ ...product, atualizado_em: new Date().toISOString() }).eq("id", existing.id);
        if (error) {
          console.error(`Falha ao atualizar ${product.nome}: ${error.message}`);
          process.exitCode = 1;
          break;
        }
        updated += 1;
      } else {
        const { error } = await supabase.from("produtos").insert({ ...product, vendedor_id: seller.id, visivel: true });
        if (error) {
          console.error(`Falha ao cadastrar ${product.nome}: ${error.message}`);
          process.exitCode = 1;
          break;
        }
        inserted += 1;
      }
    }
    if (!process.exitCode) console.log(`Seeder concluído: ${inserted} produtos cadastrados e ${updated} atualizados para a loja LayerUp.`);
  }
}
