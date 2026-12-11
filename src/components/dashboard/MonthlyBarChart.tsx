import React, { useState } from 'react';
import { formatMesCurto, formatMesLongo, maxRedondo } from '../../utils/dashboard';

const primeiraMaiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export interface BarSeries {
  key: string;
  label: string;
  color: string;
}

export interface BarDatum {
  mes: string; // YYYY-MM
  values: Record<string, number>;
}

interface MonthlyBarChartProps {
  data: BarDatum[];
  series: BarSeries[];
  /** Formata valores no tooltip e na tabela */
  format: (v: number) => string;
  /** Formata os rótulos do eixo Y (padrão: format) */
  formatAxis?: (v: number) => string;
  /** Mês ainda em andamento (desenhado mais claro, marcado como parcial) */
  mesParcial?: string;
  height?: number;
  /** Título usado na tabela acessível */
  ariaLabel: string;
}

/**
 * Barras mensais (empilhadas quando há mais de uma série), sem biblioteca externa.
 * Hover/foco mostra o tooltip do mês; "Ver tabela" mostra os números.
 */
export const MonthlyBarChart: React.FC<MonthlyBarChartProps> = ({
  data,
  series,
  format,
  formatAxis = format,
  mesParcial,
  height = 220,
  ariaLabel,
}) => {
  const [ativo, setAtivo] = useState<number | null>(null);
  const [verTabela, setVerTabela] = useState(false);

  const totais = data.map((d) => series.reduce((s, sr) => s + (d.values[sr.key] ?? 0), 0));
  const max = maxRedondo(Math.max(...totais, 0));
  const ticks = [max, max / 2, 0];
  // Rotular no máximo ~8 meses no eixo X para não encavalar
  const passoRotulo = Math.ceil(data.length / 8);

  return (
    <div>
      {series.length > 1 && (
        <div className="flex flex-wrap items-center gap-4 mb-3 text-xs text-text-secondary">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
          {mesParcial && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-border-medium opacity-60" />
              mês em andamento
            </span>
          )}
        </div>
      )}

      {verTabela ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{ariaLabel}</caption>
            <thead>
              <tr className="text-left text-xs text-text-secondary border-b border-border-light">
                <th className="py-2 pr-4 font-medium">Mês</th>
                {series.map((s) => (
                  <th key={s.key} className="py-2 pr-4 font-medium text-right">{s.label}</th>
                ))}
                {series.length > 1 && <th className="py-2 font-medium text-right">Total</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={d.mes} className="border-b border-border-light last:border-0">
                  <td className="py-2 pr-4">
                    {formatMesCurto(d.mes)}
                    {d.mes === mesParcial && <span className="text-text-light"> (parcial)</span>}
                  </td>
                  {series.map((s) => (
                    <td key={s.key} className="py-2 pr-4 text-right tabular-nums">{format(d.values[s.key] ?? 0)}</td>
                  ))}
                  {series.length > 1 && (
                    <td className="py-2 text-right tabular-nums font-semibold">{format(totais[i])}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex gap-2" role="img" aria-label={ariaLabel}>
          {/* Eixo Y */}
          <div className="flex flex-col justify-between text-[11px] text-text-light tabular-nums text-right pb-6" style={{ height }}>
            {ticks.map((t) => (
              <span key={t} className="leading-none -translate-y-1/2 first:translate-y-0 last:translate-y-0">
                {formatAxis(t)}
              </span>
            ))}
          </div>

          <div className="relative flex-1 min-w-0">
            {/* Grade */}
            <div className="absolute inset-x-0 top-0 flex flex-col justify-between pointer-events-none" style={{ height: height - 24 }}>
              {ticks.map((t) => (
                <div key={t} className={t === 0 ? 'border-t border-border-medium' : 'border-t border-dashed border-border-light'} />
              ))}
            </div>

            {/* Barras */}
            <div className="relative flex items-end gap-[2px]" style={{ height: height - 24 }} onMouseLeave={() => setAtivo(null)}>
              {data.map((d, i) => {
                const parcial = d.mes === mesParcial;
                return (
                  <button
                    key={d.mes}
                    type="button"
                    className="relative flex-1 h-full flex flex-col justify-end items-center outline-none group"
                    onMouseEnter={() => setAtivo(i)}
                    onFocus={() => setAtivo(i)}
                    onBlur={() => setAtivo(null)}
                    aria-label={`${formatMesLongo(d.mes)}: ${format(totais[i])}`}
                  >
                    <div
                      className={`w-full max-w-[40px] flex flex-col-reverse gap-[2px] transition-opacity ${
                        ativo !== null && ativo !== i ? 'opacity-50' : ''
                      } ${parcial ? 'opacity-60' : ''}`}
                      style={{ height: `${(totais[i] / max) * 100}%` }}
                    >
                      {series.map((s, si) => {
                        const v = d.values[s.key] ?? 0;
                        if (!v) return null;
                        const ultima = series.slice(si + 1).every((x) => !(d.values[x.key] ?? 0));
                        return (
                          <div
                            key={s.key}
                            className={ultima ? 'rounded-t' : ''}
                            style={{ background: s.color, flexGrow: v, minHeight: 2 }}
                          />
                        );
                      })}
                    </div>
                    {ativo === i && (
                      <div className="absolute bottom-full mb-2 z-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-text-primary text-white text-xs px-3 py-2 shadow-md pointer-events-none">
                        <div className="font-semibold mb-1">
                          {primeiraMaiuscula(formatMesLongo(d.mes))}
                          {parcial && ' (parcial)'}
                        </div>
                        {series.length > 1 &&
                          series.map((s) => (
                            <div key={s.key} className="flex items-center gap-2 tabular-nums">
                              <span className="w-2 h-2 rounded-sm" style={{ background: s.color }} />
                              {s.label}: {format(d.values[s.key] ?? 0)}
                            </div>
                          ))}
                        <div className={`tabular-nums ${series.length > 1 ? 'mt-1 pt-1 border-t border-white/20 font-semibold' : ''}`}>
                          {series.length > 1 ? 'Total: ' : ''}
                          {format(totais[i])}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Eixo X */}
            <div className="flex gap-[2px] h-6 items-end">
              {data.map((d, i) => (
                <span key={d.mes} className="flex-1 text-center text-[11px] text-text-light">
                  {i % passoRotulo === 0 || i === data.length - 1 ? formatMesCurto(d.mes) : ''}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mt-3 text-right">
        <button type="button" className="text-xs text-accent hover:text-accent-dark font-medium" onClick={() => setVerTabela((v) => !v)}>
          {verTabela ? 'Ver gráfico' : 'Ver tabela'}
        </button>
      </div>
    </div>
  );
};
