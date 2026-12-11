import { formatBRL } from './pricing';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** '2026-03' → 'mar/26' */
export function formatMesCurto(mes: string): string {
  const [a, m] = mes.split('-');
  return `${MESES[Number(m) - 1]}/${a.slice(2)}`;
}

/** '2026-03' → 'março de 2026' */
export function formatMesLongo(mes: string): string {
  const [a, m] = mes.split('-');
  return `${MESES_LONGOS[Number(m) - 1]} de ${a}`;
}

/** '2026-03-15' → '15/03/2026' */
export function formatDataBR(data: string): string {
  const [a, m, d] = data.split('-');
  return `${d}/${m}/${a}`;
}

/** R$ compacto para eixos: R$ 0 · R$ 850 · R$ 1,2 mil · R$ 15 mil */
export function formatBRLCompacto(valor: number): string {
  if (Math.abs(valor) < 1000) return `R$ ${Math.round(valor)}`;
  const mil = valor / 1000;
  return `R$ ${mil.toLocaleString('pt-BR', { maximumFractionDigits: mil < 10 ? 1 : 0 })} mil`;
}

export const formatNumero = (n: number) => n.toLocaleString('pt-BR');

export { formatBRL };

/** Máximo "redondo" para o eixo (1, 2, 2,5, 5 × 10^n). */
export function maxRedondo(valor: number): number {
  if (valor <= 0) return 1;
  const pot = 10 ** Math.floor(Math.log10(valor));
  for (const passo of [1, 2, 2.5, 5, 10]) {
    if (passo * pot >= valor) return passo * pot;
  }
  return 10 * pot;
}
