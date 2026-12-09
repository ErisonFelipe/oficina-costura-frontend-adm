import type { RomaneioCobranca } from '../types';

/** Arredonda para centavos. */
export const round2 = (n: number): number =>
  Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Converte texto digitado em número aceitando vírgula ou ponto.
 * Ex: "5,5" → 5.5 | "1.234,56" → 1234.56 | "" → 0
 */
export function parseDecimal(value: string | number | null | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  let s = String(value).trim().replace(/\s/g, '').replace(/^R\$/i, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

/** Valor da impressão de risco = valor do metro × metros. */
export function calcRisco(valorMetro: number, metros: number): number {
  return round2(valorMetro * metros);
}

/** Valor do corte (romaneios antigos não têm `valorCorte`: usa o total). */
export function getValorCorte(cobranca: RomaneioCobranca): number {
  return cobranca.valorCorte ?? cobranca.valorTotal;
}

/** Valor do risco cobrado (0 se não cobra). */
export function getValorRisco(cobranca: RomaneioCobranca): number {
  return cobranca.risco?.cobrar ? cobranca.risco.valorTotal : 0;
}
