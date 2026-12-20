import React from 'react';
import type { PagamentoStatus, RomaneioStatus } from '../../types';
import { STATUS_PAGAMENTO, STATUS_PRODUCAO, VENCIDO_CLASSES } from '../../utils/romaneioStatus';

const base =
  'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap';

export const StatusProducaoBadge: React.FC<{ status: RomaneioStatus }> = ({ status }) => {
  const c = STATUS_PRODUCAO[status] ?? STATUS_PRODUCAO.RECEBIDO;
  return <span className={`${base} ${c.classes}`}>{c.label}</span>;
};

export const PagamentoBadge: React.FC<{ status: PagamentoStatus; vencido?: boolean }> = ({
  status,
  vencido,
}) => {
  const c = STATUS_PAGAMENTO[status] ?? STATUS_PAGAMENTO.A_RECEBER;
  const atrasado = vencido && status !== 'PAGO';
  return (
    <span className={`${base} ${atrasado ? VENCIDO_CLASSES : c.classes}`}>
      {atrasado ? 'Vencido' : c.label}
    </span>
  );
};
