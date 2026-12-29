import Link from "next/link";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import MarketplaceFooter from "@/components/marketplace/marketplace-footer";

export const metadata = { title: "Aviso de Privacidade | LayerUp" };

export default function PrivacidadePage() {
  return <>
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 7 }, flex: 1 }}>
      <Box component="main">
        <Typography component="h1" variant="h3" sx={{ fontWeight: 850, mb: 1 }}>Aviso de Privacidade</Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>Versão 2026-12-29 · Última atualização: 29/12/2026</Typography>
        <Typography component="p" sx={{ mb: 2 }}>A LayerUp trata dados pessoais para operar a loja e atender compradores e vendedores. O responsável pelo serviço é Kennedy, responsável pela LayerUp. Contato de privacidade: <Link href="mailto:kennedyx.contato@gmail.com">kennedyx.contato@gmail.com</Link>.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Dados tratados e finalidades</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Cadastro e autenticação: nome, e-mail e dados técnicos da conta, para criar e proteger o acesso. O login Google também envolve o Google e o Supabase Auth.</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Perfil: telefone e foto são opcionais e usados para facilitar contato e identificação dentro da conta. Pedidos e encomendas: produtos, quantidades, preferências, descrições, medidas, andamento e valores para registrar e atender a solicitação. Avaliações e favoritos: conteúdo e escolhas associados à conta para oferecer os recursos correspondentes.</Typography>
        <Typography component="p" sx={{ mb: 2 }}>O carrinho e a opção de lembrar e-mail podem ficar no armazenamento local do navegador. A autenticação usa cookies/sessão do Supabase. Não há ferramenta de publicidade ou analytics configurada no código revisado.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Compartilhamento e fornecedores</Typography>
        <Typography component="p" sx={{ mb: 2 }}>O Supabase fornece autenticação, banco de dados e armazenamento de imagens; a Vercel hospeda a aplicação; o Google participa quando você escolhe login Google. Vendedores autorizados acessam os dados necessários para operar pedidos e encomendas da loja. O serviço WhatsApp pode guardar credenciais da sessão pareada quando um vendedor escolhe conectar sua conta. A LayerUp não envia automaticamente mensagens de pedidos atualmente.</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Esses fornecedores podem processar dados em infraestrutura fora do Brasil conforme a região e os contratos configurados. A região efetiva, os prazos de retenção dos fornecedores e as salvaguardas de transferência devem ser confirmados pelo responsável do serviço antes da operação pública.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Retenção e segurança</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Os dados permanecem enquanto necessários para manter a conta e prestar os recursos solicitados. Registros de pedidos podem ser mantidos pelo período exigido para obrigações legais e para exercício regular de direitos. Dados sem necessidade devem ser excluídos ou anonimizados. A LayerUp aplica controles de acesso, autenticação e políticas de banco; nenhuma transmissão ou armazenamento conectado à internet pode ser considerado livre de risco.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Seus direitos</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Você pode solicitar confirmação e acesso, correção, informação sobre compartilhamento e, quando aplicável, anonimização, bloqueio ou exclusão. Envie a solicitação para <Link href="mailto:kennedyx.contato@gmail.com">kennedyx.contato@gmail.com</Link>. Alguns registros podem precisar ser preservados por obrigação legal ou para exercício de direitos; explicaremos a justificativa e o tratamento aplicado.</Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 800, mt: 3 }}>Mudanças</Typography>
        <Typography component="p" sx={{ mb: 2 }}>Este aviso será atualizado quando os tratamentos mudarem. A versão aceita e a data do aceite são registradas na conta. Se uma mudança exigir novo aceite, a interface solicitará a confirmação antes de continuar.</Typography>
      </Box>
    </Container>
    <MarketplaceFooter />
  </>;
}
