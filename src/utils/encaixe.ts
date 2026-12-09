/**
 * Encaixe: quantas peças de cada tamanho saem em UMA folha.
 * Formato salvo no banco (campo texto `quantidadeEncaixados`): "2P, 4M, 5G"
 * Peças do corte = (soma do encaixe) × folhas.
 */

export interface EncaixeItem {
  quantidade: number;
  tamanho: string; // "" quando veio só o número (romaneios antigos)
}

export interface EncaixeParse {
  itens: EncaixeItem[];
  invalidos: string[]; // trechos que não foram entendidos
}

/**
 * Lê o que foi digitado. Aceita vírgula, ponto e vírgula, barra ou espaço
 * como separador, e número antes ou depois do tamanho:
 *   "2p, 4m, 5g" | "2P 4M 5G" | "P2; M4" | "12" (antigo, sem tamanho)
 */
export function parseEncaixe(texto: string | null | undefined): EncaixeParse {
  const itens: EncaixeItem[] = [];
  const invalidos: string[] = [];
  if (!texto) return { itens, invalidos };

  const tokens = texto
    .split(/[,;/]+/)
    .flatMap((parte) => parte.trim().split(/\s+(?=\d)|(?<=[a-zA-Z])\s+(?=[a-zA-Z]+\d)/))
    .map((t) => t.trim())
    .filter(Boolean);

  for (const token of tokens) {
    const numPrimeiro = token.match(/^(\d+)\s*([a-zA-Z]*)$/);
    const tamPrimeiro = token.match(/^([a-zA-Z]+)\s*(\d+)$/);
    if (numPrimeiro) {
      itens.push({ quantidade: Number(numPrimeiro[1]), tamanho: numPrimeiro[2].toUpperCase() });
    } else if (tamPrimeiro) {
      itens.push({ quantidade: Number(tamPrimeiro[2]), tamanho: tamPrimeiro[1].toUpperCase() });
    } else {
      invalidos.push(token);
    }
  }
  return { itens, invalidos };
}

/** Formata para salvar: [{2,P},{4,M}] → "2P, 4M" */
export function formatEncaixe(itens: EncaixeItem[]): string {
  return itens.map((i) => `${i.quantidade}${i.tamanho}`).join(', ');
}

/** Peças por folha (soma do encaixe). */
export function totalPorFolha(texto: string | null | undefined): number {
  return parseEncaixe(texto).itens.reduce((acc, i) => acc + i.quantidade, 0);
}

/** Peças do corte = peças por folha × folhas (0 se faltar algum dos dois). */
export function calcPecas(
  encaixe: string | null | undefined,
  folhas: string | number | null | undefined
): number {
  const porFolha = totalPorFolha(encaixe);
  const nFolhas = Number(folhas) || 0;
  return porFolha > 0 && nFolhas > 0 ? porFolha * nFolhas : 0;
}
