import React from 'react';

export interface RankingItem {
  key: string;
  label: string;
  /** Valor que define o tamanho da barra */
  value: number;
  /** Texto do valor à direita */
  valueLabel: string;
  /** Linha secundária (ex: "5 romaneios · último em 12/11") */
  meta?: string;
}

interface RankingListProps {
  items: RankingItem[];
}

/** Lista ranqueada com barra horizontal proporcional ao maior valor. */
export const RankingList: React.FC<RankingListProps> = ({ items }) => {
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <ol className="space-y-4">
      {items.map((item, idx) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3 mb-1.5">
            <span className="text-sm font-medium text-text-primary truncate">
              <span className="text-text-light tabular-nums mr-2">{idx + 1}.</span>
              {item.label}
            </span>
            <span className="text-sm font-semibold text-text-primary tabular-nums whitespace-nowrap">
              {item.valueLabel}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-bg-secondary overflow-hidden">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
          {item.meta && <p className="text-xs text-text-light mt-1">{item.meta}</p>}
        </li>
      ))}
    </ol>
  );
};
