/**
 * Formata um número de telefone brasileiro para o formato do WhatsApp.
 * Ex: "(11) 99999-9999" → "5511999999999"
 */
export function formatPhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');

  // Se já tem o código do país (55), usa direto
  if (digits.startsWith('55') && digits.length >= 12) {
    return digits;
  }

  // Adiciona o código do Brasil
  return `55${digits}`;
}

/**
 * Abre a conversa do WhatsApp com a mensagem pronta.
 * Usa api.whatsapp.com/send em vez de wa.me: o redirecionamento do wa.me
 * estraga emojis no WhatsApp Web (chegavam como "�").
 * Precisa ser chamado direto no clique (senão o navegador bloqueia a aba).
 */
export function openWhatsApp(phone: string, message: string): void {
  // encodeURIComponent (espaço = %20); URLSearchParams usaria "+"
  const url =
    `https://api.whatsapp.com/send?phone=${formatPhoneForWhatsApp(phone)}` +
    `&text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

interface RomaneioForWhatsApp {
  numero: string;
  cliente: string;
  produto: string;
  data: string;
  quantidadePecas: number;
  cobranca: {
    valorTotal: number;
  };
}

interface PdfInfo {
  /** PDF vai anexado (compartilhamento do celular). */
  anexo?: boolean;
  /** Link público do PDF (WhatsApp Web / computador). */
  url?: string;
  expiresAt?: string;
}

/**
 * Monta a mensagem padrão do romaneio para o WhatsApp.
 */
export function buildRomaneioMessage(romaneio: RomaneioForWhatsApp, pdf: PdfInfo = {}): string {
  const dataFormatada = romaneio.data.split('-').reverse().join('/');
  const valorFormatado = romaneio.cobranca.valorTotal.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  let linhaPdf = '📎 O PDF do romaneio segue em anexo.';
  if (!pdf.anexo && pdf.url) {
    const validade = pdf.expiresAt
      ? ` (link válido até ${new Date(pdf.expiresAt).toLocaleDateString('pt-BR')})`
      : '';
    linhaPdf = `📄 Romaneio em PDF${validade}:\n${pdf.url}`;
  }

  return `Olá, ${romaneio.cliente}! 👋

Segue o romaneio *#${romaneio.numero}* da Lunnexx.

📅 Data: ${dataFormatada}
📦 Produto: ${romaneio.produto}
🔢 Quantidade: ${romaneio.quantidadePecas.toLocaleString('pt-BR')} peças
💰 Valor total: ${valorFormatado}

${linhaPdf}

Qualquer dúvida, é só chamar!`;
}

interface CobrancaWhatsApp {
  cliente: string;
  totalAberto: number;
  romaneios: { numero: string; data: string; saldo: number; vencimento: string | null; vencido: boolean }[];
}

/**
 * Mensagem de lembrete de pagamento com os romaneios em aberto do cliente.
 */
export function buildCobrancaMessage(c: CobrancaWhatsApp): string {
  const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const br = (iso: string) => iso.split('-').reverse().join('/');

  const linhas = c.romaneios
    .map((r) => {
      const venc = r.vencimento ? ` · venc. ${br(r.vencimento)}${r.vencido ? ' ⚠️' : ''}` : '';
      return `• *#${r.numero}* (${br(r.data)}): ${brl(r.saldo)}${venc}`;
    })
    .join('\n');

  return `Olá, ${c.cliente}! 👋

Passando para lembrar dos romaneios em aberto com a Lunnexx:

${linhas}

💰 Total em aberto: *${brl(c.totalAberto)}*

Se já tiver feito o pagamento, pode desconsiderar e me mandar o comprovante. Obrigado!`;
}
