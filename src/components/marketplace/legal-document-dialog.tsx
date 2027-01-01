"use client";

import CloseRounded from "@mui/icons-material/CloseRounded";
import GavelRounded from "@mui/icons-material/GavelRounded";
import PolicyOutlined from "@mui/icons-material/PolicyOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export type LegalDocument = "terms" | "privacy";

type LegalDocumentDialogProps = {
  open: boolean;
  document: LegalDocument;
  onClose: () => void;
  onDocumentChange: (document: LegalDocument) => void;
};

export default function LegalDocumentDialog({ open, document, onClose, onDocumentChange }: LegalDocumentDialogProps) {
  const isTerms = document === "terms";
  const title = isTerms ? "Termos de Uso" : "Aviso de Privacidade";

  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" scroll="paper" aria-labelledby="legal-document-title" slotProps={{ paper: { sx: { maxHeight: "min(84dvh, 780px)", borderRadius: { xs: "18px", sm: "22px" }, overflow: "hidden" } } }}>
    <DialogTitle component="div" id="legal-document-title" sx={{ px: { xs: 2.5, sm: 3.5 }, py: 2, borderBottom: 1, borderColor: "divider" }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", pr: 5 }}>
        <Box sx={{ width: 42, height: 42, borderRadius: "13px", flexShrink: 0, display: "grid", placeItems: "center", bgcolor: "action.hover", color: "primary.main" }}>{isTerms ? <GavelRounded /> : <PolicyOutlined />}</Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 820, lineHeight: 1.25 }}>{title}</Typography>
          <Typography variant="caption" color="text.secondary">Versão 2027-01-01 · Atualizado em 01/01/2027</Typography>
        </Box>
      </Stack>
      <IconButton aria-label="Fechar documento e voltar" onClick={onClose} sx={{ position: "absolute", right: 12, top: 12, color: "text.secondary" }}><CloseRounded /></IconButton>
    </DialogTitle>
    <DialogContent dividers sx={{ px: { xs: 2.5, sm: 3.5 }, py: 2.5, "& p": { lineHeight: 1.75 }, "& h2": { mt: 2.8, mb: .8 } }}>
      {isTerms ? <>
        <Typography component="p" sx={{ mt: 0 }}>Estes termos regulam o acesso e o uso da LayerUp, uma loja de produtos impressos em 3D com catálogo, avaliações, pedidos e solicitações personalizadas. Ao criar uma conta, você confirma que leu e aceitou estes termos e o nosso <Link component="button" type="button" onClick={() => onDocumentChange("privacy")} underline="always" sx={{ fontWeight: 700 }}>Aviso de Privacidade</Link>.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Conta e segurança</Typography>
        <Typography component="p">Informe dados corretos, mantenha sua senha em sigilo e avise a LayerUp se suspeitar de acesso não autorizado. A conta é pessoal. O acesso de vendedor depende de autorização administrativa e pode ser removido quando necessário.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Pedidos e pagamentos</Typography>
        <Typography component="p">O pedido registra os produtos, quantidades, cores, valores e preferências de entrega. A plataforma não processa pagamentos: comprador e equipe combinam o pagamento presencialmente. A disponibilidade e a confirmação final do pedido dependem da equipe da loja.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Avaliações e solicitações</Typography>
        <Typography component="p">Você é responsável pelo conteúdo que envia. Não publique dados pessoais de terceiros, conteúdo ilegal, ofensivo ou que viole direitos. Avaliações podem ser exibidas sem identificar o autor pelo nome ou pelo identificador da conta. A equipe pode moderar ou remover conteúdo incompatível com estes termos.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Disponibilidade e alterações</Typography>
        <Typography component="p">A LayerUp pode atualizar catálogo, recursos e estes termos. Mudanças relevantes serão apresentadas aos usuários antes de novo aceite quando necessário. A plataforma pode ficar temporariamente indisponível para manutenção ou por falhas de fornecedores.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Contato</Typography>
        <Typography component="p">Fale com a LayerUp pelo e-mail <Link href="mailto:kennedyx.contato@gmail.com">kennedyx.contato@gmail.com</Link>.</Typography>
      </> : <>
        <Typography component="p" sx={{ mt: 0 }}>A LayerUp trata dados pessoais para operar a loja e atender compradores e vendedores. O controlador é identificado neste aviso como Kennedy, responsável pela LayerUp; a identificação civil completa e eventual pessoa jurídica operadora ainda precisa ser confirmada. Contato de privacidade: <Link href="mailto:kennedyx.contato@gmail.com">kennedyx.contato@gmail.com</Link>.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Dados tratados e finalidades</Typography>
        <Typography component="p">Cadastro e autenticação: nome, e-mail e dados técnicos da conta, para criar e proteger o acesso. O login Google também envolve o Google e o Supabase Auth.</Typography>
        <Typography component="p">Perfil: telefone e foto são opcionais e usados para facilitar contato e identificação dentro da conta. Pedidos e encomendas: produtos, quantidades, preferências, descrições, medidas, andamento e valores para registrar e atender a solicitação. Em encomendas, podem ser enviados textos, imagens e arquivos técnicos de impressão 3D; comprador e equipe autorizada podem trocar mensagens privadas sobre a solicitação. Avaliações e favoritos: conteúdo e escolhas associados à conta para oferecer os recursos correspondentes.</Typography>
        <Typography component="p">O carrinho e a opção de lembrar e-mail podem ficar no armazenamento local do navegador. A autenticação usa cookies/sessão do Supabase. Não há ferramenta de publicidade ou analytics configurada no código revisado.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Compartilhamento e fornecedores</Typography>
        <Typography component="p">O Supabase fornece autenticação, banco de dados e armazenamento; a Vercel hospeda a aplicação; o Google participa quando você escolhe login Google; e o Resend pode processar seu e-mail para enviar atualizações do andamento dos pedidos. Vendedores autorizados acessam os dados necessários para operar pedidos e encomendas da loja. As mensagens de pedidos e encomendas ficam disponíveis ao comprador e à equipe autorizada correspondente. Os anexos de encomendas ficam em armazenamento privado; o acesso usa autorização e links temporários. O serviço WhatsApp pode guardar credenciais da sessão pareada quando um vendedor escolhe conectar sua conta.</Typography>
        <Typography component="p">Esses fornecedores podem processar dados em infraestrutura fora do Brasil conforme a região e os contratos configurados. A região efetiva, os prazos de retenção dos fornecedores e as salvaguardas de transferência ainda precisam ser confirmados pelo responsável do serviço. As conversas não usam criptografia ponta a ponta; o controle atual restringe o acesso no banco às partes autorizadas da solicitação.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Retenção e segurança</Typography>
        <Typography component="p">Os prazos específicos de retenção ainda não foram definidos. A intenção operacional é manter os dados enquanto necessários para a conta, os pedidos e as solicitações; registros podem ser preservados quando exigidos por lei ou para exercício regular de direitos. O responsável precisa formalizar prazos por categoria e o processo de exclusão ou anonimização. A LayerUp aplica autenticação, políticas de acesso no banco e armazenamento privado para anexos; esses controles reduzem exposição, mas não eliminam todos os riscos.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Seus direitos</Typography>
        <Typography component="p">Você pode solicitar confirmação e acesso, correção, informação sobre compartilhamento, portabilidade, oposição e, quando aplicável, anonimização, bloqueio ou exclusão. Envie a solicitação para <Link href="mailto:kennedyx.contato@gmail.com">kennedyx.contato@gmail.com</Link>. Também é possível peticionar à ANPD. Alguns registros podem precisar ser preservados por obrigação legal ou para exercício de direitos; explicaremos a justificativa e o tratamento aplicado.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Mudanças</Typography>
        <Typography component="p">Este aviso será atualizado quando os tratamentos mudarem. A versão aceita e a data do aceite são registradas no cadastro. Se uma mudança exigir novo aceite, a interface solicitará a confirmação antes de continuar.</Typography>
      </>}
    </DialogContent>
    <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, py: 1.5 }}>
      <Button onClick={onClose} variant="contained" startIcon={<CloseRounded />} sx={{ minWidth: 120, borderRadius: "12px" }}>Fechar</Button>
    </DialogActions>
  </Dialog>;
}
