import type { PagamentoStatus, RomaneioStatus } from '../types';

export const STATUS_PRODUCAO: Record<
  RomaneioStatus,
  { label: string; classes: string; dot: string }
> = {
  RECEBIDO: {
    label: 'Recebido',
    classes: 'bg-slate-50 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  },
  EM_CORTE: {
    label: 'Em corte',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
  },
  PRONTO: {
    label: 'Pronto',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  ENTREGUE: {
    label: 'Entregue',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
};

/** Vencido sobrepõe A receber/Parcial (vermelho). */
export const VENCIDO_CLASSES = 'bg-red-50 text-red-700 border-red-200';

export const ORDEM_STATUS: RomaneioStatus[] = ['RECEBIDO', 'EM_CORTE', 'PRONTO', 'ENTREGUE'];

export const STATUS_PAGAMENTO: Record<
  PagamentoStatus,
  { label: string; classes: string; dot: string }
> = {
  A_RECEBER: {
    label: 'A receber',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  PARCIAL: {
    label: 'Parcial',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
  },
  PAGO: {
    label: 'Pago',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
};

/** Hoje (YYYY-MM-DD) no fuso de São Paulo, igual à API. */
export function hojeISO(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

export function estaVencido(r: { vencimento: string | null; pagamentoStatus: PagamentoStatus }) {
  return !!r.vencimento && r.pagamentoStatus !== 'PAGO' && r.vencimento < hojeISO();
}

export const formatDataBR = (iso: string | null | undefined) =>
  iso ? iso.split('-').reverse().join('/') : '';
