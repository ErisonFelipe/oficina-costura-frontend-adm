import React from 'react';
import { motion } from 'framer-motion';
import type { IconType } from 'react-icons';
import { FiArrowDownRight, FiArrowUpRight, FiMinus } from 'react-icons/fi';

interface KpiCardProps {
  title: string;
  value: string;
  icon: IconType;
  /** Variação % contra o período anterior (null = sem base de comparação) */
  delta?: number | null;
  hint?: string;
  delay?: number;
}

export const KpiCard: React.FC<KpiCardProps> = ({ title, value, icon: Icon, delta, hint, delay = 0 }) => {
  const temDelta = delta !== undefined;
  const sobe = (delta ?? 0) > 0;
  const desce = (delta ?? 0) < 0;
  const DeltaIcon = sobe ? FiArrowUpRight : desce ? FiArrowDownRight : FiMinus;
  const deltaCor = sobe ? 'text-emerald-700 bg-emerald-50' : desce ? 'text-red-700 bg-red-50' : 'text-text-secondary bg-bg-secondary';

  return (
    <motion.div
      className="card p-5"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-text-secondary">{title}</span>
        <div className="w-9 h-9 rounded-lg bg-accent-bg border border-accent-light flex items-center justify-center">
          <Icon className="w-4 h-4 text-accent" />
        </div>
      </div>
      <div className="text-2xl lg:text-3xl font-serif font-semibold text-text-primary mb-2 tabular-nums">
        {value}
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs min-h-[22px]">
        {temDelta && (
          delta === null ? (
            <span className="text-text-light">sem base de comparação</span>
          ) : (
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-semibold tabular-nums ${deltaCor}`}>
              <DeltaIcon className="w-3.5 h-3.5" aria-hidden />
              {delta > 0 ? '+' : ''}
              {delta.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
            </span>
          )
        )}
        {hint && <span className="text-text-light">{hint}</span>}
      </div>
    </motion.div>
  );
};
