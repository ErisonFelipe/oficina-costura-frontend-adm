import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  FiAlertTriangle,
  FiChevronDown,
  FiChevronUp,
  FiDollarSign,
  FiFileText,
  FiRefreshCw,
  FiSend,
  FiUsers,
} from 'react-icons/fi';
import { api } from '../lib/api';
import type { RecebiveisData, RecebivelCliente } from '../types';
import { formatBRL } from '../utils/pricing';
import { buildCobrancaMessage, openWhatsApp } from '../utils/whatsapp';
import { formatPhoneBR } from '../utils/cliente';
import { KpiCard } from '../components/dashboard/KpiCard';
import { EmptyState } from '../components/ui/EmptyState';
import { PagamentoBadge, StatusProducaoBadge } from '../components/ui/RomaneioBadges';
import { formatDataBR } from '../utils/romaneioStatus';

/** Contas a receber: o que cada cliente ainda deve, com os vencidos primeiro. */
export const Recebiveis: React.FC = () => {
  const navigate = useNavigate();
  const [dados, setDados] = useState<RecebiveisData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [aberto, setAberto] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.romaneios.recebiveis();
      setDados(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar contas a receber');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const cobrar = (c: RecebivelCliente) => {
    if (!c.phone) {
      toast.error('Cliente sem telefone no cadastro. Vincule o romaneio a um cliente.');
      return;
    }
    openWhatsApp(c.phone, buildCobrancaMessage(c));
  };

  const resumo = dados?.resumo;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-text-primary mb-2">A receber</h1>
          <p className="text-sm text-text-secondary">
            Romaneios com saldo em aberto, agrupados por cliente.
          </p>
        </div>
        <button onClick={carregar} disabled={isLoading} className="btn btn-outline self-start">
          <FiRefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>

      {resumo && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KpiCard title="Total em aberto" value={formatBRL(resumo.totalAberto)} icon={FiDollarSign} />
          <KpiCard
            title="Vencido"
            value={formatBRL(resumo.totalVencido)}
            icon={FiAlertTriangle}
            hint={`${resumo.romaneiosVencidos} romaneio(s)`}
            delay={0.05}
          />
          <KpiCard
            title="Romaneios em aberto"
            value={String(resumo.romaneiosAbertos)}
            icon={FiFileText}
            delay={0.1}
          />
          <KpiCard title="Clientes devendo" value={String(resumo.clientes)} icon={FiUsers} delay={0.15} />
        </div>
      )}

      <div className="card overflow-hidden">
        {isLoading && !dados ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-3 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !dados || dados.clientes.length === 0 ? (
          <EmptyState
            icon={FiDollarSign}
            title="Nada a receber"
            description="Todos os romaneios estão pagos. Aproveite enquanto dura."
          />
        ) : (
          <div className="divide-y divide-border-light">
            {dados.clientes.map((c, index) => {
              const expandido = aberto === c.chave;
              return (
                <motion.div
                  key={c.chave}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.03 }}
                >
                  <div
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-bg-secondary cursor-pointer"
                    onClick={() => setAberto(expandido ? null : c.chave)}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-text-primary truncate">
                        {c.cliente}
                      </div>
                      <div className="text-xs text-text-light">
                        {c.romaneios.length} romaneio(s)
                        {c.phone ? ` · ${formatPhoneBR(c.phone)}` : ' · sem telefone'}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-serif text-lg font-bold text-accent">
                          {formatBRL(c.totalAberto)}
                        </div>
                        {c.totalVencido > 0 && (
                          <div className="text-xs font-semibold text-red-600">
                            {formatBRL(c.totalVencido)} vencido
                          </div>
                        )}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          cobrar(c);
                        }}
                        className="btn text-sm text-white"
                        style={{ backgroundColor: '#25D366' }}
                        title="Mandar lembrete pelo WhatsApp"
                      >
                        <FiSend className="w-4 h-4" />
                        Cobrar
                      </button>
                      {expandido ? (
                        <FiChevronUp className="w-4 h-4 text-text-light" />
                      ) : (
                        <FiChevronDown className="w-4 h-4 text-text-light" />
                      )}
                    </div>
                  </div>

                  {expandido && (
                    <div className="bg-bg-secondary px-6 py-3 space-y-2">
                      {c.romaneios.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => navigate(`/romaneios/${r.id}`)}
                          className="w-full text-left bg-white rounded-lg border border-border-light px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 hover:border-accent-light"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-mono text-sm font-semibold text-accent mr-2">
                              {r.numero}
                            </span>
                            <span className="text-sm text-text-secondary">{r.produto}</span>
                            <div className="text-xs text-text-light">
                              {formatDataBR(r.data)}
                              {r.vencimento ? ` · vence ${formatDataBR(r.vencimento)}` : ' · sem vencimento'}
                              {r.vencido ? ` · ${r.diasAtraso} dia(s) de atraso` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusProducaoBadge status={r.status} />
                            <PagamentoBadge status={r.pagamentoStatus} vencido={r.vencido} />
                            <div className="text-right min-w-[110px]">
                              <div className="text-sm font-semibold">{formatBRL(r.saldo)}</div>
                              {r.valorPago > 0 && (
                                <div className="text-[11px] text-text-light">
                                  de {formatBRL(r.total)}
                                </div>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
