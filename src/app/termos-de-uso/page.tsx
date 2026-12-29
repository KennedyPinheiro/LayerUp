import Link from "next/link";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import MarketplaceFooter from "@/components/marketplace/marketplace-footer";

export const metadata = { title: "Termos de Uso | LayerUp" };

export default function TermosDeUsoPage() {
  return <>
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 7 }, flex: 1 }}>
      <Box component="main">
        <Typography component="h1" variant="h3" sx={{ fontWeight: 850, mb: 1 }}>Termos de Uso</Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>Versão 2026-12-29 · Última atualização: 29/12/2026</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Estes termos regulam o acesso e o uso da LayerUp, uma loja de produtos impressos em 3D com catálogo, avaliações, pedidos e solicitações personalizadas. Ao criar uma conta ou entrar nela, você confirma que leu e aceitou estes termos e o nosso <Link href="/privacidade">Aviso de Privacidade</Link>.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Conta e segurança</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Informe dados corretos, mantenha sua senha em sigilo e avise a LayerUp se suspeitar de acesso não autorizado. A conta é pessoal. O acesso de vendedor depende de autorização administrativa e pode ser removido quando necessário.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Pedidos e pagamentos</Typography>
        <Typography component="p" sx={{ mb: 2 }}>O pedido registra os produtos, quantidades, cores, valores e preferências de entrega. A plataforma não processa pagamentos: comprador e equipe combinam o pagamento presencialmente. A disponibilidade e a confirmação final do pedido dependem da equipe da loja.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Avaliações e solicitações</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Você é responsável pelo conteúdo que envia. Não publique dados pessoais de terceiros, conteúdo ilegal, ofensivo ou que viole direitos. Avaliações podem ser exibidas publicamente sem identificar o autor pelo nome ou pelo identificador da conta. A equipe pode moderar ou remover conteúdo incompatível com estes termos.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Disponibilidade e alterações</Typography>
        <Typography component="p" sx={{ mb: 2 }}>A LayerUp pode atualizar catálogo, recursos e estes termos. Mudanças relevantes serão apresentadas aos usuários antes de novo aceite quando necessário. A plataforma pode ficar temporariamente indisponível para manutenção ou por falhas de fornecedores.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Contato</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Fale com a LayerUp pelo e-mail <Link href="mailto:kennedyx.contato@gmail.com">kennedyx.contato@gmail.com</Link>. Para informações sobre tratamento de dados, consulte o <Link href="/privacidade">Aviso de Privacidade</Link>.</Typography>
      </Box>
    </Container>
    <MarketplaceFooter />
  </>;
}
