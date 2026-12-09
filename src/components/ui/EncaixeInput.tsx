import React from 'react';
import { calcPecas, formatEncaixe, parseEncaixe, totalPorFolha } from '../../utils/encaixe';

interface EncaixeInputProps {
  value: string;
  onChange: (value: string) => void;
  folhas?: string | number | null;
  disabled?: boolean;
}

/**
 * Campo de encaixe: o usuário digita "2p, 4m, 5g" e vê na hora
 * quantas peças saem por folha e o total do corte (× folhas).
 * Ao sair do campo, o texto é padronizado para "2P, 4M, 5G".
 */
export const EncaixeInput: React.FC<EncaixeInputProps> = ({
  value,
  onChange,
  folhas,
  disabled,
}) => {
  const { itens, invalidos } = parseEncaixe(value);
  const porFolha = totalPorFolha(value);
  const nFolhas = Number(folhas) || 0;
  const pecas = calcPecas(value, folhas);

  const handleBlur = () => {
    // Só padroniza se tudo foi entendido (não some com o que o usuário digitou)
    if (itens.length > 0 && invalidos.length === 0) {
      const padrao = formatEncaixe(itens);
      if (padrao !== value) onChange(padrao);
    }
  };

  return (
    <div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={handleBlur}
        placeholder="Ex: 2P, 4M, 5G"
        disabled={disabled}
        className={`input ${invalidos.length > 0 ? 'border-red-400' : ''}`}
      />

      {itens.length > 0 && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1 text-xs">
          {itens.map((item, i) => (
            <span
              key={`${item.tamanho}-${i}`}
              className="px-2 py-0.5 rounded-full bg-accent-bg text-accent font-semibold"
            >
              {item.quantidade} {item.tamanho || 'pç'}
            </span>
          ))}
          <span className="text-text-secondary">
            = {porFolha.toLocaleString('pt-BR')} por folha
            {nFolhas > 0 && (
              <>
                {' '}× {nFolhas.toLocaleString('pt-BR')} folhas ={' '}
                <strong className="text-text-primary">
                  {pecas.toLocaleString('pt-BR')} peças
                </strong>
              </>
            )}
          </span>
        </div>
      )}

      {invalidos.length > 0 && (
        <p className="mt-1 text-xs text-red-500">
          Não entendi: {invalidos.join(', ')}. Use quantidade + tamanho (ex: 2P, 4M).
        </p>
      )}
    </div>
  );
};
