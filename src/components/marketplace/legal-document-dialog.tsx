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
          <Typography variant="caption" color="text.secondary">Versão 2026-12-29 · Atualizado em 29/12/2026</Typography>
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
        <Typography component="p" sx={{ mt: 0 }}>A LayerUp trata dados pessoais para operar a loja e atender compradores e vendedores. O responsável pelo serviço é Kennedy, responsável pela LayerUp. Contato de privacidade: <Link href="mailto:kennedyx.contato@gmail.com">kennedyx.contato@gmail.com</Link>.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Dados tratados e finalidades</Typography>
        <Typography component="p">Cadastro e autenticação: nome, e-mail e dados técnicos da conta, para criar e proteger o acesso. O login Google também envolve o Google e o Supabase Auth.</Typography>
        <Typography component="p">Perfil: telefone e foto são opcionais e usados para facilitar contato e identificação dentro da conta. Pedidos e encomendas: produtos, quantidades, preferências, descrições, medidas, andamento e valores para registrar e atender a solicitação. Avaliações e favoritos: conteúdo e escolhas associados à conta para oferecer os recursos correspondentes.</Typography>
        <Typography component="p">O carrinho e a opção de lembrar e-mail podem ficar no armazenamento local do navegador. A autenticação usa cookies/sessão do Supabase. Não há ferramenta de publicidade ou analytics configurada no código revisado.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Compartilhamento e fornecedores</Typography>
        <Typography component="p">O Supabase fornece autenticação, banco de dados e armazenamento de imagens; a Vercel hospeda a aplicação; o Google participa quando você escolhe login Google; e o Resend pode processar seu e-mail para enviar atualizações do andamento dos pedidos. Vendedores autorizados acessam os dados necessários para operar pedidos e encomendas da loja. Mensagens relacionadas a pedidos ficam disponíveis somente ao comprador e à equipe autorizada da loja. O serviço WhatsApp pode guardar credenciais da sessão pareada quando um vendedor escolhe conectar sua conta.</Typography>
        <Typography component="p">Esses fornecedores podem processar dados em infraestrutura fora do Brasil conforme a região e os contratos configurados. A região efetiva, os prazos de retenção dos fornecedores e as salvaguardas de transferência devem ser confirmados pelo responsável do serviço.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Retenção e segurança</Typography>
        <Typography component="p">Os dados permanecem enquanto necessários para manter a conta e prestar os recursos solicitados. Registros de pedidos podem ser mantidos pelo período exigido para obrigações legais e para exercício regular de direitos. Dados sem necessidade devem ser excluídos ou anonimizados. A LayerUp aplica controles de acesso, autenticação e políticas de banco; nenhum armazenamento conectado à internet pode ser considerado livre de risco.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Seus direitos</Typography>
        <Typography component="p">Você pode solicitar confirmação e acesso, correção, informação sobre compartilhamento e, quando aplicável, anonimização, bloqueio ou exclusão. Envie a solicitação para <Link href="mailto:kennedyx.contato@gmail.com">kennedyx.contato@gmail.com</Link>. Alguns registros podem precisar ser preservados por obrigação legal ou para exercício de direitos; explicaremos a justificativa e o tratamento aplicado.</Typography>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>Mudanças</Typography>
        <Typography component="p">Este aviso será atualizado quando os tratamentos mudarem. A versão aceita e a data do aceite são registradas no cadastro. Se uma mudança exigir novo aceite, a interface solicitará a confirmação antes de continuar.</Typography>
      </>}
    </DialogContent>
    <DialogActions sx={{ px: { xs: 2.5, sm: 3.5 }, py: 1.5 }}>
      <Button onClick={onClose} variant="contained" startIcon={<CloseRounded />} sx={{ minWidth: 120, borderRadius: "12px" }}>Fechar</Button>
    </DialogActions>
  </Dialog>;
}
