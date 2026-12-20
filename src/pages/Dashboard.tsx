import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiArrowRight,
  FiClipboard,
  FiDollarSign,
  FiFileText,
  FiInfo,
  FiLayers,
  FiTag,
  FiUserX,
} from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { KpiCard } from '../components/dashboard/KpiCard';
import { MonthlyBarChart } from '../components/dashboard/MonthlyBarChart';
import { RankingList } from '../components/dashboard/RankingList';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { api } from '../lib/api';
import { usePermissoes } from '../hooks/usePermissoes';
import type { DashboardData, Quote, QuoteStats } from '../types';
import {
  formatBRL,
  formatBRLCompacto,
  formatDataBR,
  formatMesLongo,
  formatNumero,
} from '../utils/dashboard';

// Cores validadas para daltonismo (corte = cor da marca, risco = azul)
const COR_CORTE = '#C67B5C';
const COR_RISCO = '#3B6EA8';

const PERIODOS = [3, 6, 12] as const;

type OrdemClientes = 'romaneios' | 'faturamento';

const Painel: React.FC<{
  titulo: string;
  subtitulo?: string;
  acao?: React.ReactNode;
  className?: string;
  delay?: number;
  children: React.ReactNode;
}> = ({ titulo, subtitulo, acao, className = '', delay = 0.2, children }) => (
  <motion.section
    className={`card p-5 lg:p-6 ${className}`}
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
  >
    <div className="flex items-start justify-between gap-4 mb-5">
      <div>
        <h2 className="font-serif text-lg font-semibold text-text-primary">{titulo}</h2>
        {subtitulo && <p className="text-xs text-text-secondary">{subtitulo}</p>}
      </div>
      {acao}
    </div>
    {children}
  </motion.section>
);

export const Dashboard: React.FC = () => {
  // Só o Administrador vê números financeiros (a API devolve 403 aos outros)
  const { verFinanceiro: podeVerFinanceiro } = usePermissoes();

  const [meses, setMeses] = useState<number>(12);
  const [dados, setDados] = useState<DashboardData | null>(null);
  const [quoteStats, setQuoteStats] = useState<QuoteStats | null>(null);
  const [recentQuotes, setRecentQuotes] = useState<Quote[]>([]);
  const [erro, setErro] = useState(false);
  const [ordemClientes, setOrdemClientes] = useState<OrdemClientes>('romaneios');

  // Orçamentos: carrega uma vez
  useEffect(() => {
    let mounted = true;
    Promise.all([api.quotes.stats(), api.quotes.list({ limit: 5, page: 1 })])
      .then(([statsRes, quotesRes]) => {
        if (!mounted) return;
        setQuoteStats(statsRes.data);
        setRecentQuotes(quotesRes.data);
      })
      .catch((err) => console.error('Erro ao carregar orçamentos:', err));
    return () => {
      mounted = false;
    };
  }, []);

  // Indicadores: recarrega quando muda o período
  useEffect(() => {
    if (!podeVerFinanceiro) return;
    let mounted = true;
    api.dashboard
      .get(meses)
      .then((res) => {
        if (!mounted) return;
        setDados(res.data);
        setErro(false);
      })
      .catch((err) => {
        console.error('Erro ao carregar dashboard:', err);
        if (mounted) setErro(true);
      });
    return () => {
      mounted = false;
    };
  }, [meses, podeVerFinanceiro]);

  const clientesOrdenados = useMemo(() => {
    if (!dados) return [];
    return [...dados.topClientes]
      .sort((a, b) =>
        ordemClientes === 'romaneios'
          ? b.romaneios - a.romaneios || b.faturamento - a.faturamento
          : b.faturamento - a.faturamento || b.romaneios - a.romaneios
      )
      .slice(0, 5);
  }, [dados, ordemClientes]);

  // Só mostra o spinner na primeira carga; ao trocar o período mantém os dados antigos na tela
  const isLoading = podeVerFinanceiro && !dados && !erro;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-text-light">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  const rotuloPeriodo = 'vs período anterior';
  const mes = dados?.mesAtual;
  const progressoMes = mes ? (mes.diaDoMes / mes.diasNoMes) * 100 : 0;
  // Projeção só faz sentido depois de alguns dias de mês
  const mostrarProjecao = !!mes && mes.diaDoMes >= 5 && mes.faturamento > 0;
  const vsMesPassado =
    mes && mes.faturamentoMesPassado > 0
      ? ((mes.projecao - mes.faturamentoMesPassado) / mes.faturamentoMesPassado) * 100
      : null;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Cabeçalho + filtro de período */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-text-primary mb-2">Dashboard</h1>
          <p className="text-sm text-text-secondary">
            {podeVerFinanceiro
              ? "Como estão os cortes, o faturamento e os clientes da oficina."
              : "Últimos orçamentos recebidos pelo site."}
          </p>
        </div>
        {podeVerFinanceiro && (
          <div className="inline-flex rounded-lg border border-border-light bg-white p-1" role="group" aria-label="Período">
            {PERIODOS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setMeses(p)}
                aria-pressed={meses === p}
                className={`px-3 py-1.5 text-sm rounded-md font-medium transition-colors ${
                  meses === p ? 'bg-accent text-white' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {p} meses
              </button>
            ))}
          </div>
        )}
      </div>

      {podeVerFinanceiro && erro && (
        <div className="card p-5 mb-8 text-sm text-red-700 bg-red-50 border-red-200">
          Não foi possível carregar os indicadores. Tente recarregar a página.
        </div>
      )}

      {dados && mes && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-6">
            <KpiCard
              title="Faturamento"
              value={formatBRL(dados.totais.faturamento)}
              icon={FiDollarSign}
              delta={dados.variacao.faturamento}
              hint={rotuloPeriodo}
              delay={0}
            />
            <KpiCard
              title="Romaneios"
              value={formatNumero(dados.totais.romaneios)}
              icon={FiFileText}
              delta={dados.variacao.romaneios}
              hint={rotuloPeriodo}
              delay={0.05}
            />
            <KpiCard
              title="Ticket médio"
              value={formatBRL(dados.totais.ticketMedio)}
              icon={FiTag}
              delta={dados.variacao.ticketMedio}
              hint="por romaneio"
              delay={0.1}
            />
            <KpiCard
              title="Peças cortadas"
              value={formatNumero(dados.totais.pecas)}
              icon={FiLayers}
              delta={dados.variacao.pecas}
              hint={`${formatBRL(dados.totais.valorMedioPeca)}/peça`}
              delay={0.15}
            />
          </div>

          {/* Faturamento mensal + mês atual */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mb-6">
            <Painel
              titulo="Faturamento por mês"
              subtitulo="Soma dos romaneios pela data do romaneio (corte + impressão de risco)"
              className="lg:col-span-2"
            >
              <MonthlyBarChart
                ariaLabel="Faturamento por mês"
                data={dados.mensal.map((m) => ({
                  mes: m.mes,
                  values: { corte: m.faturamento - m.faturamentoRisco, risco: m.faturamentoRisco },
                }))}
                series={[
                  { key: 'corte', label: 'Corte', color: COR_CORTE },
                  { key: 'risco', label: 'Impressão de risco', color: COR_RISCO },
                ]}
                format={formatBRL}
                formatAxis={formatBRLCompacto}
                mesParcial={mes.mes}
              />
              <p className="mt-4 flex items-start gap-2 text-xs text-text-light">
                <FiInfo className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden />
                Valores brutos. Para mostrar lucro de verdade, o sistema ainda precisa registrar os custos
                (material, mão de obra, despesas fixas).
              </p>
            </Painel>

            <Painel titulo="Este mês" subtitulo={formatMesLongo(mes.mes)} delay={0.25}>
              <div className="text-3xl font-serif font-semibold text-text-primary tabular-nums">
                {formatBRL(mes.faturamento)}
              </div>
              <p className="text-sm text-text-secondary mb-5">
                em {formatNumero(mes.romaneios)} {mes.romaneios === 1 ? 'romaneio' : 'romaneios'}
              </p>

              <div className="mb-1 flex justify-between text-xs text-text-light">
                <span>Dia {mes.diaDoMes} de {mes.diasNoMes}</span>
                <span className="tabular-nums">{Math.round(progressoMes)}% do mês</span>
              </div>
              <div className="h-1.5 rounded-full bg-bg-secondary overflow-hidden mb-5">
                <div className="h-full rounded-full bg-accent" style={{ width: `${progressoMes}%` }} />
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-text-secondary">Projeção do mês</dt>
                  <dd className="font-semibold tabular-nums text-text-primary">
                    {mostrarProjecao ? formatBRL(mes.projecao) : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-text-secondary">Mês passado</dt>
                  <dd className="font-semibold tabular-nums text-text-primary">{formatBRL(mes.faturamentoMesPassado)}</dd>
                </div>
                {mostrarProjecao && vsMesPassado !== null && (
                  <p className="text-xs text-text-light">
                    No ritmo atual, o mês fecha{' '}
                    <strong className={vsMesPassado >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                      {Math.abs(vsMesPassado).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%{' '}
                      {vsMesPassado >= 0 ? 'acima' : 'abaixo'}
                    </strong>{' '}
                    do mês passado.
                  </p>
                )}
                {!mostrarProjecao && (
                  <p className="text-xs text-text-light">A projeção aparece a partir do 5º dia do mês.</p>
                )}
              </dl>

              <Link
                to="/quotes"
                className="mt-6 flex items-center justify-between rounded-lg bg-accent-bg border border-accent-light px-4 py-3 text-sm hover:border-accent transition-colors"
              >
                <span className="text-text-primary">
                  <strong className="tabular-nums">{dados.orcamentosPendentes}</strong>{' '}
                  {dados.orcamentosPendentes === 1 ? 'orçamento pendente' : 'orçamentos pendentes'}
                </span>
                <FiArrowRight className="w-4 h-4 text-accent" />
              </Link>
            </Painel>
          </div>

          {/* Clientes, romaneios por mês, produtos */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mb-6">
            <Painel
              titulo="Clientes mais frequentes"
              subtitulo={`${dados.totais.clientesAtendidos} clientes atendidos no período`}
              delay={0.3}
              acao={
                <select
                  value={ordemClientes}
                  onChange={(e) => setOrdemClientes(e.target.value as OrdemClientes)}
                  className="text-xs border border-border-light rounded-md px-2 py-1 bg-white text-text-secondary"
                  aria-label="Ordenar clientes por"
                >
                  <option value="romaneios">por romaneios</option>
                  <option value="faturamento">por faturamento</option>
                </select>
              }
            >
              {clientesOrdenados.length === 0 ? (
                <p className="text-sm text-text-light">Nenhum romaneio no período.</p>
              ) : (
                <RankingList
                  items={clientesOrdenados.map((c) => ({
                    key: c.clientId ?? c.nome,
                    label: c.nome,
                    value: ordemClientes === 'romaneios' ? c.romaneios : c.faturamento,
                    valueLabel:
                      ordemClientes === 'romaneios'
                        ? `${c.romaneios} ${c.romaneios === 1 ? 'romaneio' : 'romaneios'}`
                        : formatBRL(c.faturamento),
                    meta:
                      ordemClientes === 'romaneios'
                        ? `${formatBRL(c.faturamento)} · ${c.participacao.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}% do faturamento`
                        : `${c.romaneios} romaneios · último em ${formatDataBR(c.ultimoRomaneio)}`,
                  }))}
                />
              )}
            </Painel>

            <Painel titulo="Romaneios por mês" subtitulo="Quantidade de ordens de corte" delay={0.35}>
              <MonthlyBarChart
                ariaLabel="Romaneios por mês"
                data={dados.mensal.map((m) => ({ mes: m.mes, values: { romaneios: m.romaneios } }))}
                series={[{ key: 'romaneios', label: 'Romaneios', color: COR_CORTE }]}
                format={(v) => `${formatNumero(v)} ${v === 1 ? 'romaneio' : 'romaneios'}`}
                formatAxis={(v) => formatNumero(v)}
                mesParcial={mes.mes}
                height={200}
              />
            </Painel>

            <Painel titulo="Produtos mais cortados" subtitulo="Por quantidade de peças no período" delay={0.4}>
              {dados.topProdutos.length === 0 ? (
                <p className="text-sm text-text-light">Nenhum romaneio no período.</p>
              ) : (
                <RankingList
                  items={dados.topProdutos.map((p) => ({
                    key: p.produto,
                    label: p.produto,
                    value: p.pecas,
                    valueLabel: `${formatNumero(p.pecas)} peças`,
                    meta: `${p.romaneios} ${p.romaneios === 1 ? 'romaneio' : 'romaneios'} · ${formatBRL(p.faturamento)}`,
                  }))}
                />
              )}
            </Painel>
          </div>
        </>
      )}

      {/* Clientes sumidos + últimos orçamentos */}
      <div className={`grid grid-cols-1 ${dados ? 'lg:grid-cols-3' : ''} gap-4 lg:gap-6`}>
        {dados && (
          <Painel
            titulo="Clientes sumidos"
            subtitulo="Mandavam serviço e estão há mais de 45 dias sem romaneio"
            delay={0.45}
          >
            {dados.clientesSumidos.length === 0 ? (
              <EmptyState icon={FiUserX} title="Ninguém sumido" description="Todos os clientes mandaram serviço recentemente." />
            ) : (
              <ul className="divide-y divide-border-light -my-2">
                {dados.clientesSumidos.map((c) => (
                  <li key={c.nome} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">{c.nome}</p>
                      <p className="text-xs text-text-light">
                        {c.totalRomaneios} romaneios · último em {formatDataBR(c.ultimoRomaneio)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5 whitespace-nowrap tabular-nums">
                      {c.diasSemPedido} dias
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Painel>
        )}

        <motion.div
          className={`card overflow-hidden ${dados ? 'lg:col-span-2' : ''}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <div className="flex items-center justify-between p-6 border-b border-border-light">
            <div>
              <h2 className="font-serif text-lg font-semibold text-text-primary">Últimos orçamentos</h2>
              <p className="text-xs text-text-secondary">
                {quoteStats
                  ? `${quoteStats.pending} ${quoteStats.pending === 1 ? 'pendente' : 'pendentes'} · ${quoteStats.inProgress} em andamento · ${quoteStats.completed} ${quoteStats.completed === 1 ? 'concluído' : 'concluídos'}`
                  : 'As 5 solicitações mais recentes'}
              </p>
            </div>
            <Link to="/quotes" className="btn btn-ghost text-sm">
              Ver todos
              <FiArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {recentQuotes.length === 0 ? (
            <EmptyState
              icon={FiClipboard}
              title="Nenhum orçamento ainda"
              description="Quando alguém solicitar um orçamento pelo site, aparecerá aqui."
            />
          ) : (
            <div className="divide-y divide-border-light">
              {recentQuotes.map((quote) => (
                <Link
                  key={quote.id}
                  to={`/quotes/${quote.id}`}
                  className="block p-4 lg:p-5 hover:bg-bg-secondary transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-semibold text-sm text-text-primary truncate">{quote.name}</span>
                        <Badge status={quote.status} />
                      </div>
                      <p className="text-xs text-text-light line-clamp-1">{quote.message}</p>
                    </div>
                    <div className="text-xs text-text-light whitespace-nowrap flex-shrink-0">
                      {formatDistanceToNow(new Date(quote.createdAt), { addSuffix: true, locale: ptBR })}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
