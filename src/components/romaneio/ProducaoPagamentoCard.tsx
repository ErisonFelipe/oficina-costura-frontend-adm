import React, { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiActivity, FiCheck, FiCheckCircle, FiDollarSign, FiRotateCcw } from 'react-icons/fi';
import { api } from '../../lib/api';
import type { Romaneio, RomaneioStatus, UpdatePagamentoPayload } from '../../types';
import { formatBRL } from '../../utils/pricing';
import { parseDecimal, round2 } from '../../utils/risco';
import { PagamentoBadge } from '../ui/RomaneioBadges';
import { ORDEM_STATUS, STATUS_PRODUCAO, estaVencido, formatDataBR, hojeISO } from '../../utils/romaneioStatus';

interface Props {
  romaneio: Romaneio;
  onChange: (romaneio: Romaneio) => void;
  podeVerFinanceiro: boolean;
}

const FORMAS = ['PIX', 'Dinheiro', 'Transferência', 'Boleto', 'Cartão'];

/**
 * Status de produção (todos os perfis) e pagamento (só ADMIN/MANAGER).
 * Salva na hora, sem passar pelo "Editar" do romaneio.
 */
export const ProducaoPagamentoCard: React.FC<Props> = ({
  romaneio,
  onChange,
  podeVerFinanceiro,
}) => {
  const [salvando, setSalvando] = useState<string | null>(null);
  const [registrando, setRegistrando] = useState(false);
  const [valorAgora, setValorAgora] = useState('');
  const [dataPgto, setDataPgto] = useState(hojeISO());
  const [forma, setForma] = useState(romaneio.formaPagamento || 'PIX');
  const [vencimento, setVencimento] = useState(romaneio.vencimento ?? '');

  // Salva o vencimento ao sair do campo (o onChange do date dispara
  // a cada dígito do ano enquanto a pessoa digita)
  const salvarVencimento = () => {
    if (vencimento === (romaneio.vencimento ?? '')) return;
    if (vencimento && !/^\d{4}-\d{2}-\d{2}$/.test(vencimento)) return;
    salvarPagamento(
      { vencimento: vencimento || null },
      vencimento ? 'Vencimento salvo' : 'Vencimento removido'
    );
  };

  const total = round2(Number(romaneio.cobranca?.valorTotal) || 0);
  const pago = round2(romaneio.valorPago || 0);
  const saldo = round2(Math.max(total - pago, 0));
  const vencido = estaVencido(romaneio);
  const idxAtual = ORDEM_STATUS.indexOf(romaneio.status);

  const mudarStatus = async (status: RomaneioStatus) => {
    if (status === romaneio.status || salvando) return;
    setSalvando('status');
    try {
      const res = await api.romaneios.updateStatus(romaneio.id, status);
      onChange(res.data);
      toast.success(`Status: ${STATUS_PRODUCAO[status].label}`);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao mudar status');
    } finally {
      setSalvando(null);
    }
  };

  const salvarPagamento = async (payload: UpdatePagamentoPayload, msg: string) => {
    setSalvando('pagamento');
    try {
      const res = await api.romaneios.updatePagamento(romaneio.id, payload);
      onChange(res.data);
      toast.success(msg);
      return true;
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar pagamento');
      return false;
    } finally {
      setSalvando(null);
    }
  };

  const registrar = async () => {
    const valor = round2(parseDecimal(valorAgora));
    if (valor <= 0) {
      toast.error('Informe o valor recebido');
      return;
    }
    const ok = await salvarPagamento(
      { valorPago: round2(pago + valor), pagoEm: dataPgto || null, formaPagamento: forma },
      `Pagamento de ${formatBRL(valor)} registrado`
    );
    if (ok) {
      setRegistrando(false);
      setValorAgora('');
    }
  };

  const quitar = () =>
    salvarPagamento(
      { quitar: true, pagoEm: dataPgto || hojeISO(), formaPagamento: forma },
      'Romaneio marcado como pago'
    );

  const desfazer = () => {
    if (!confirm('Zerar os pagamentos registrados deste romaneio?')) return;
    salvarPagamento({ valorPago: 0, pagoEm: null }, 'Pagamentos zerados');
  };

  return (
    <motion.div className="card p-6" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      {/* ===== PRODUÇÃO ===== */}
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border-light">
        <FiActivity className="w-4 h-4 text-accent" />
        <h2 className="font-serif text-lg font-semibold">Produção</h2>
        {romaneio.statusEm && (
          <span className="ml-auto text-xs text-text-light">
            desde {new Date(romaneio.statusEm).toLocaleDateString('pt-BR')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {ORDEM_STATUS.map((s, i) => {
          const atual = s === romaneio.status;
          const feito = i < idxAtual;
          return (
            <button
              key={s}
              type="button"
              onClick={() => mudarStatus(s)}
              disabled={!!salvando}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-semibold transition-all disabled:opacity-60 ${
                atual
                  ? 'border-accent bg-accent text-white shadow-sm'
                  : feito
                    ? 'border-accent-light bg-accent-bg text-accent'
                    : 'border-border-light bg-white text-text-secondary hover:border-accent-light'
              }`}
            >
              {feito ? (
                <FiCheck className="w-4 h-4" />
              ) : (
                <span
                  className={`w-2 h-2 rounded-full ${atual ? 'bg-white' : STATUS_PRODUCAO[s].dot}`}
                />
              )}
              {STATUS_PRODUCAO[s].label}
            </button>
          );
        })}
      </div>

      {/* ===== PAGAMENTO ===== */}
      {podeVerFinanceiro && (
        <>
          <div className="flex items-center gap-2 mt-6 mb-4 pb-3 border-b border-border-light">
            <FiDollarSign className="w-4 h-4 text-accent" />
            <h2 className="font-serif text-lg font-semibold">Pagamento</h2>
            <span className="ml-auto">
              <PagamentoBadge status={romaneio.pagamentoStatus} vencido={vencido} />
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-text-light font-semibold mb-1">
                Total
              </div>
              <div className="text-sm font-semibold">{formatBRL(total)}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-text-light font-semibold mb-1">
                Pago
              </div>
              <div className="text-sm font-semibold text-emerald-700">{formatBRL(pago)}</div>
              {romaneio.pagoEm && pago > 0 && (
                <div className="text-[11px] text-text-light">
                  em {formatDataBR(romaneio.pagoEm)}
                  {romaneio.formaPagamento ? ` · ${romaneio.formaPagamento}` : ''}
                </div>
              )}
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-text-light font-semibold mb-1">
                Saldo
              </div>
              <div
                className={`font-serif text-xl font-bold ${saldo > 0 ? (vencido ? 'text-red-600' : 'text-accent') : 'text-emerald-700'}`}
              >
                {formatBRL(saldo)}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="sm:w-48">
              <label className="label">Vencimento</label>
              <input
                type="date"
                value={vencimento}
                disabled={!!salvando}
                onChange={(e) => setVencimento(e.target.value)}
                onBlur={salvarVencimento}
                className={`input ${vencido ? 'border-red-300 text-red-700' : ''}`}
              />
            </div>

            <div className="flex flex-wrap gap-2 sm:ml-auto">
              {saldo > 0 && !registrando && (
                <>
                  <button
                    type="button"
                    onClick={() => setRegistrando(true)}
                    disabled={!!salvando}
                    className="btn btn-outline text-sm"
                  >
                    <FiDollarSign className="w-4 h-4" />
                    Registrar pagamento
                  </button>
                  <button
                    type="button"
                    onClick={quitar}
                    disabled={!!salvando}
                    className="btn btn-primary text-sm"
                  >
                    <FiCheckCircle className="w-4 h-4" />
                    Marcar como pago
                  </button>
                </>
              )}
              {pago > 0 && !registrando && (
                <button
                  type="button"
                  onClick={desfazer}
                  disabled={!!salvando}
                  className="btn btn-outline text-sm text-red-600 hover:bg-red-50"
                  title="Zerar pagamentos"
                >
                  <FiRotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {registrando && (
            <div className="mt-4 p-4 rounded-lg bg-bg-secondary grid sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="label">Valor recebido agora</label>
                <input
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  value={valorAgora}
                  onChange={(e) => setValorAgora(e.target.value)}
                  placeholder={formatBRL(saldo)}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Data</label>
                <input
                  type="date"
                  value={dataPgto}
                  onChange={(e) => setDataPgto(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Forma</label>
                <select value={forma} onChange={(e) => setForma(e.target.value)} className="input">
                  {FORMAS.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRegistrando(false)}
                  disabled={!!salvando}
                  className="btn btn-outline text-sm flex-1"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={registrar}
                  disabled={!!salvando}
                  className="btn btn-primary text-sm flex-1"
                >
                  Salvar
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
};
