import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiArrowLeft,
  FiPlus,
  FiTrash2,
  FiSave,
  FiDollarSign,
  FiPackage,
  FiUser,
  FiFileText,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { usePermissoes } from '../hooks/usePermissoes';
import type { GradeItem } from '../types';
import { ClientAutocomplete } from '../components/ui/ClientAutocomplete';
import {
  getUnitPrice,
  getTotalPrice,
  getPriceRange,
  getRangeLabel,
  formatBRL,
} from '../utils/pricing';
import { calcRisco, parseDecimal, round2 } from '../utils/risco';
import { calcPecas } from '../utils/encaixe';
import { EncaixeInput } from '../components/ui/EncaixeInput';

interface FormData {
  cliente: string;
  clientId: string | null;
  data: string;
  produto: string;
  referencia: string;
  tipoTecido: string;
  quantidadeRolos: string;
  quantidadeFolhas: string;
  quantidadeEncaixados: string;
  quantidadePecas: string;
  quantidadeVolumes: string;
  cortadorResponsavel: string;
  conferidoPor: string;
  observacoes: string;
}

const initialFormData: FormData = {
  cliente: '',
  clientId: null,
  data: new Date().toISOString().split('T')[0], // hoje, formato YYYY-MM-DD
  produto: '',
  referencia: '',
  tipoTecido: '',
  quantidadeRolos: '',
  quantidadeFolhas: '',
  quantidadeEncaixados: '',
  quantidadePecas: '',
  quantidadeVolumes: '',
  cortadorResponsavel: '',
  conferidoPor: '',
  observacoes: '',
};

export const RomaneioForm: React.FC = () => {
  const { verFinanceiro } = usePermissoes();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormData>(initialFormData);
  const [grade, setGrade] = useState<GradeItem[]>([
    { cor: '', tamanho: '', quantidade: 0 },
  ]);
  const [cobrancaObservacao, setCobrancaObservacao] = useState('');
  const [vencimento, setVencimento] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // ===== PREÇO DO CORTE =====
  // Três modos, do mais automático ao mais manual:
  //  1. Tabela:             unitário da tabela × peças
  //  2. Unitário especial:  unitário digitado × peças (cliente especial)
  //  3. Corte fechado:      valor do corte digitado direto
  // O preço especial NÃO é perdido quando a quantidade de peças muda.
  const [valorUnitarioInput, setValorUnitarioInput] = useState('');
  const [valorCorteInput, setValorCorteInput] = useState('');
  const [unitarioManual, setUnitarioManual] = useState(false);
  const [corteManual, setCorteManual] = useState(false);

  // Impressão de risco (opcional)
  const [cobrarRisco, setCobrarRisco] = useState(false);
  const [riscoValorMetroInput, setRiscoValorMetroInput] = useState('');
  const [riscoMetrosInput, setRiscoMetrosInput] = useState('');

  const quantidadePecasNum = Number(form.quantidadePecas) || 0;
  const valorUnitarioCalculado = getUnitPrice(quantidadePecasNum);
  const valorTotalCalculado = getTotalPrice(quantidadePecasNum);
  const rangeAplicado = getPriceRange(quantidadePecasNum);

  const valorUnitarioNum = unitarioManual
    ? parseDecimal(valorUnitarioInput)
    : valorUnitarioCalculado;
  const corteCalculado = unitarioManual
    ? round2(valorUnitarioNum * quantidadePecasNum)
    : valorTotalCalculado;
  const valorCorteNum = corteManual ? parseDecimal(valorCorteInput) : corteCalculado;

  // O que aparece nos inputs (calculado enquanto o usuário não mexe)
  const valorUnitarioExibido = unitarioManual
    ? valorUnitarioInput
    : quantidadePecasNum > 0
      ? valorUnitarioCalculado.toFixed(2)
      : '';
  const valorCorteExibido = corteManual
    ? valorCorteInput
    : quantidadePecasNum > 0
      ? corteCalculado.toFixed(2)
      : '';

  const handleValorUnitarioChange = (value: string) => {
    setValorUnitarioInput(value);
    setUnitarioManual(true);
    setCorteManual(false); // corte volta a seguir unitário × peças
  };

  const handleValorCorteChange = (value: string) => {
    setValorCorteInput(value);
    setCorteManual(true);
  };

  const usarTabela = () => {
    setUnitarioManual(false);
    setCorteManual(false);
  };

  // Totais (corte + risco)
  const riscoValorMetroNum = parseDecimal(riscoValorMetroInput);
  const riscoMetrosNum = parseDecimal(riscoMetrosInput);
  const valorRisco = cobrarRisco ? calcRisco(riscoValorMetroNum, riscoMetrosNum) : 0;
  const totalGeral = round2(valorCorteNum + valorRisco);

  // ===== ENCAIXE × FOLHAS → PEÇAS =====
  // Mudou encaixe ou folhas? Recalcula as peças (o campo continua editável).
  useEffect(() => {
    const pecas = calcPecas(form.quantidadeEncaixados, form.quantidadeFolhas);
    if (pecas > 0) {
      setForm((prev) => ({ ...prev, quantidadePecas: String(pecas) }));
    }
  }, [form.quantidadeEncaixados, form.quantidadeFolhas]);

  // ===== HANDLERS DO FORM =====
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // ===== HANDLERS DA GRADE =====
  const addGradeItem = () => {
    setGrade((prev) => [...prev, { cor: '', tamanho: '', quantidade: 0 }]);
  };

  const removeGradeItem = (index: number) => {
    if (grade.length === 1) {
      toast.error('Adicione pelo menos uma linha na grade');
      return;
    }
    setGrade((prev) => prev.filter((_, i) => i !== index));
  };

  const updateGradeItem = (
    index: number,
    field: keyof GradeItem,
    value: string | number
  ) => {
    setGrade((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        if (field === 'quantidade') {
          return { ...item, quantidade: Number(value) || 0 };
        }
        return { ...item, [field]: value };
      })
    );
  };

  // Total de peças da grade (somatório)
  const totalGrade = grade.reduce((acc, item) => acc + (item.quantidade || 0), 0);

  // Sincronizar "quantidadePecas" com o total da grade (opcional)
  const handleSyncPecasWithGrade = () => {
    setForm((prev) => ({ ...prev, quantidadePecas: String(totalGrade) }));
  };

  // ===== VALIDAÇÃO =====
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.cliente.trim()) newErrors.cliente = 'Cliente é obrigatório';
    if (!form.data) newErrors.data = 'Data é obrigatória';
    if (!form.produto.trim()) newErrors.produto = 'Produto é obrigatório';
    if (!form.quantidadePecas || Number(form.quantidadePecas) < 1) {
      newErrors.quantidadePecas = 'Quantidade de peças é obrigatória';
    }

    const gradeValida = grade.every(
      (item) => item.cor.trim() && item.quantidade >= 0
    );
    if (!gradeValida) {
      newErrors.grade = 'Preencha todas as cores da grade';
    }
    if (grade.length === 0) {
      newErrors.grade = 'Adicione pelo menos uma linha na grade';
    }

    if (cobrarRisco) {
      if (riscoValorMetroNum <= 0) newErrors.riscoValorMetro = 'Informe o valor do metro';
      if (riscoMetrosNum <= 0) newErrors.riscoMetros = 'Informe a metragem';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ===== SUBMIT =====
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        cliente: form.cliente.trim(),
        clientId: form.clientId,
        data: form.data,
        produto: form.produto.trim(),
        referencia: form.referencia.trim() || undefined,
        tipoTecido: form.tipoTecido.trim() || undefined,
        quantidadeRolos: form.quantidadeRolos
          ? Number(form.quantidadeRolos)
          : undefined,
        quantidadeFolhas: form.quantidadeFolhas
          ? Number(form.quantidadeFolhas)
          : undefined,
        quantidadeEncaixados: form.quantidadeEncaixados || undefined,
        quantidadePecas: Number(form.quantidadePecas),
        quantidadeVolumes: form.quantidadeVolumes
          ? Number(form.quantidadeVolumes)
          : undefined,
        cortadorResponsavel: form.cortadorResponsavel.trim() || undefined,
        conferidoPor: form.conferidoPor.trim() || undefined,
        grade: grade.map((item) => ({
          cor: item.cor.trim(),
          tamanho: item.tamanho?.trim() || '',
          quantidade: Number(item.quantidade) || 0,
        })),
        cobranca: {
          valorUnitario: valorUnitarioNum,
          valorCorte: valorCorteNum,
          risco: {
            cobrar: cobrarRisco,
            valorMetro: cobrarRisco ? riscoValorMetroNum : 0,
            metros: cobrarRisco ? riscoMetrosNum : 0,
          },
          observacao: cobrancaObservacao.trim() || undefined,
        },
        observacoes: form.observacoes.trim() || undefined,
        vencimento: verFinanceiro ? vencimento || null : undefined,
      };

      const response = await api.romaneios.create(payload);
      toast.success(`Romaneio ${response.data.numero} criado com sucesso!`);
      navigate(`/romaneios/${response.data.id}`);
    } catch (err: any) {
      console.error(err);
      const message =
        err?.details
          ? Object.values(err.details).flat().join(', ')
          : err?.message || 'Erro ao criar romaneio';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/romaneios')}
          className="p-2 rounded-lg hover:bg-bg-secondary transition-colors"
          aria-label="Voltar"
        >
          <FiArrowLeft className="w-5 h-5 text-text-secondary" />
        </button>
        <div>
          <h1 className="font-serif text-3xl font-semibold text-text-primary">
            Novo Romaneio
          </h1>
          <p className="text-sm text-text-secondary">
            Preencha os dados do corte para gerar o romaneio.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ===== DADOS GERAIS ===== */}
        <motion.div
          className="card p-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border-light">
            <FiUser className="w-4 h-4 text-accent" />
            <h2 className="font-serif text-lg font-semibold">Dados Gerais</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Cliente *</label>
              <ClientAutocomplete
                value={form.cliente}
                clientId={form.clientId}
                onChange={(name, id) =>
                  setForm((prev) => ({ ...prev, cliente: name, clientId: id }))
                }
                disabled={isSubmitting}
                error={!!errors.cliente}
              />
              {errors.cliente && (
                <p className="mt-1 text-xs text-red-500">{errors.cliente}</p>
              )}
            </div>
            <div>
              <label className="label">Data *</label>
              <input
                type="date"
                name="data"
                value={form.data}
                onChange={handleChange}
                disabled={isSubmitting}
                className={`input ${errors.data ? 'border-red-400' : ''}`}
              />
              {errors.data && (
                <p className="mt-1 text-xs text-red-500">{errors.data}</p>
              )}
            </div>
            <div>
              <label className="label">Produto *</label>
              <input
                type="text"
                name="produto"
                value={form.produto}
                onChange={handleChange}
                placeholder="Ex: Cropped ombro a ombro"
                disabled={isSubmitting}
                className={`input ${errors.produto ? 'border-red-400' : ''}`}
              />
              {errors.produto && (
                <p className="mt-1 text-xs text-red-500">{errors.produto}</p>
              )}
            </div>
            <div>
              <label className="label">Referência</label>
              <input
                type="text"
                name="referencia"
                value={form.referencia}
                onChange={handleChange}
                placeholder="Ex: 7010"
                disabled={isSubmitting}
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Tipo de tecido</label>
              <input
                type="text"
                name="tipoTecido"
                value={form.tipoTecido}
                onChange={handleChange}
                placeholder="Ex: Malha PV"
                disabled={isSubmitting}
                className="input"
              />
            </div>
          </div>
        </motion.div>

        {/* ===== INFO DO CORTE ===== */}
        <motion.div
          className="card p-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
        >
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border-light">
            <FiPackage className="w-4 h-4 text-accent" />
            <h2 className="font-serif text-lg font-semibold">
              Informações do Corte
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-start">
            <div>
              <label className="label">Rolos</label>
              <input
                type="number"
                name="quantidadeRolos"
                value={form.quantidadeRolos}
                onChange={handleChange}
                placeholder="0"
                min="0"
                disabled={isSubmitting}
                className="input"
              />
            </div>
            <div>
              <label className="label">Folhas</label>
              <input
                type="number"
                name="quantidadeFolhas"
                value={form.quantidadeFolhas}
                onChange={handleChange}
                placeholder="0"
                min="0"
                disabled={isSubmitting}
                className="input"
              />
            </div>
            <div className="col-span-2">
              <label className="label">Encaixe (por folha)</label>
              <EncaixeInput
                value={form.quantidadeEncaixados}
                onChange={(v) => setForm((prev) => ({ ...prev, quantidadeEncaixados: v }))}
                folhas={form.quantidadeFolhas}
                disabled={isSubmitting}
              />
            </div>
            <div>
              <label className="label">
                Peças *
                {totalGrade > 0 && form.quantidadePecas !== String(totalGrade) && (
                  <button
                    type="button"
                    onClick={handleSyncPecasWithGrade}
                    className="ml-2 text-accent hover:underline text-[10px] normal-case"
                  >
                    usar total da grade
                  </button>
                )}
              </label>
              <input
                type="number"
                name="quantidadePecas"
                value={form.quantidadePecas}
                onChange={handleChange}
                placeholder="0"
                min="1"
                disabled={isSubmitting}
                className={`input ${errors.quantidadePecas ? 'border-red-400' : ''}`}
              />
              {errors.quantidadePecas && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.quantidadePecas}
                </p>
              )}
            </div>
            <div>
              <label className="label">Volumes</label>
              <input
                type="number"
                name="quantidadeVolumes"
                value={form.quantidadeVolumes}
                onChange={handleChange}
                placeholder="0"
                min="0"
                disabled={isSubmitting}
                className="input"
              />
            </div>
          </div>
        </motion.div>

        {/* ===== GRADE ===== */}
        <motion.div
          className="card p-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-border-light">
            <div className="flex items-center gap-2">
              <FiFileText className="w-4 h-4 text-accent" />
              <h2 className="font-serif text-lg font-semibold">
                Grade / Distribuição
              </h2>
            </div>
            <button
              type="button"
              onClick={addGradeItem}
              disabled={isSubmitting}
              className="btn btn-outline text-xs py-2 px-4"
            >
              <FiPlus className="w-3.5 h-3.5" />
              Adicionar cor
            </button>
          </div>

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {grade.map((item, index) => (
                <motion.div
                  key={index}
                  className="grid grid-cols-12 gap-3 items-end"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="col-span-5 sm:col-span-5">
                    {index === 0 && <label className="label">Cor *</label>}
                    <input
                      type="text"
                      value={item.cor}
                      onChange={(e) =>
                        updateGradeItem(index, 'cor', e.target.value)
                      }
                      placeholder="Ex: Marrom"
                      disabled={isSubmitting}
                      className="input"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-3">
                    {index === 0 && <label className="label">Tamanho</label>}
                    <input
                      type="text"
                      value={item.tamanho || ''}
                      onChange={(e) =>
                        updateGradeItem(index, 'tamanho', e.target.value)
                      }
                      placeholder="Opcional"
                      disabled={isSubmitting}
                      className="input"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-3">
                    {index === 0 && (
                      <label className="label">Quantidade *</label>
                    )}
                    <input
                      type="number"
                      value={item.quantidade || ''}
                      onChange={(e) =>
                        updateGradeItem(index, 'quantidade', e.target.value)
                      }
                      placeholder="0"
                      min="0"
                      disabled={isSubmitting}
                      className="input"
                    />
                  </div>
                  <div className="col-span-1">
                    {index === 0 && (
                      <label className="label opacity-0">Ações</label>
                    )}
                    <button
                      type="button"
                      onClick={() => removeGradeItem(index)}
                      disabled={isSubmitting || grade.length === 1}
                      className="w-full p-2.5 rounded-lg hover:bg-red-50 text-text-secondary hover:text-red-600 transition-colors disabled:opacity-30"
                      title="Remover"
                    >
                      <FiTrash2 className="w-4 h-4 mx-auto" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {errors.grade && (
            <p className="mt-2 text-xs text-red-500">{errors.grade}</p>
          )}

          {/* Total da grade */}
          <div className="mt-4 pt-4 border-t border-dashed border-border-medium flex items-center justify-between">
            <span className="text-sm font-semibold text-text-secondary">
              Total da grade
            </span>
            <span className="font-serif text-xl font-bold text-accent">
              {totalGrade.toLocaleString('pt-BR')} peças
            </span>
          </div>
        </motion.div>

               {/* ===== COBRANÇA ===== */}
        <motion.div
          className="card p-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border-light">
            <FiDollarSign className="w-4 h-4 text-accent" />
            <h2 className="font-serif text-lg font-semibold">Cobrança</h2>
          </div>

          {quantidadePecasNum > 0 && (
            <div className="mb-4 p-3 rounded-lg bg-accent-bg border border-accent-light">
              <div className="text-xs uppercase tracking-wider text-accent font-semibold mb-1">
                Faixa de preço sugerida
              </div>
              <div className="text-sm text-text-primary font-medium">
                {getRangeLabel(rangeAplicado)}
              </div>
              {(unitarioManual || corteManual) && (
                <div className="text-xs text-amber-700 mt-2 flex flex-wrap items-center gap-2">
                  <span>
                    ⭐ Preço especial:{' '}
                    {corteManual
                      ? 'valor do corte fechado manualmente.'
                      : `${formatBRL(valorUnitarioNum)} por peça (tabela: ${formatBRL(valorUnitarioCalculado)}).`}
                  </span>
                  <button
                    type="button"
                    onClick={usarTabela}
                    className="underline hover:no-underline"
                  >
                    voltar para a tabela
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Valor unitário (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                value={valorUnitarioExibido}
                onChange={(e) => handleValorUnitarioChange(e.target.value)}
                placeholder="0.00"
                disabled={isSubmitting}
                className="input"
              />
              <p className="mt-1 text-xs text-text-light">
                Altere para cobrar um preço especial por peça.
              </p>
            </div>
            <div>
              <label className="label">Valor do corte (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                value={valorCorteExibido}
                onChange={(e) => handleValorCorteChange(e.target.value)}
                placeholder="0.00"
                disabled={isSubmitting}
                className="input font-semibold"
              />
              <p className="mt-1 text-xs text-text-light">
                {corteManual
                  ? `Unitário × peças daria ${formatBRL(corteCalculado)}`
                  : `${formatBRL(valorUnitarioNum)} × ${quantidadePecasNum.toLocaleString('pt-BR')} peças`}
              </p>
            </div>
          </div>

          {/* ===== IMPRESSÃO DE RISCO ===== */}
          <div className="mt-6 pt-4 border-t border-dashed border-border-medium">
            <label className="label">Cobrar impressão de risco?</label>
            <div className="flex gap-2" role="radiogroup" aria-label="Cobrar impressão de risco">
              {[
                { value: true, label: 'Sim' },
                { value: false, label: 'Não' },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  role="radio"
                  aria-checked={cobrarRisco === opt.value}
                  onClick={() => setCobrarRisco(opt.value)}
                  disabled={isSubmitting}
                  className={`btn text-xs py-2 px-5 ${
                    cobrarRisco === opt.value ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <AnimatePresence initial={false}>
              {cobrarRisco && (
                <motion.div
                  className="grid sm:grid-cols-3 gap-4 mt-4"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div>
                    <label className="label">Valor do metro (R$) *</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={riscoValorMetroInput}
                      onChange={(e) => setRiscoValorMetroInput(e.target.value)}
                      placeholder="Ex: 8,00"
                      disabled={isSubmitting}
                      className={`input ${errors.riscoValorMetro ? 'border-red-400' : ''}`}
                    />
                    {errors.riscoValorMetro && (
                      <p className="mt-1 text-xs text-red-500">{errors.riscoValorMetro}</p>
                    )}
                  </div>
                  <div>
                    <label className="label">Metros de risco *</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={riscoMetrosInput}
                      onChange={(e) => setRiscoMetrosInput(e.target.value)}
                      placeholder="Ex: 5,5"
                      disabled={isSubmitting}
                      className={`input ${errors.riscoMetros ? 'border-red-400' : ''}`}
                    />
                    {errors.riscoMetros && (
                      <p className="mt-1 text-xs text-red-500">{errors.riscoMetros}</p>
                    )}
                  </div>
                  <div>
                    <label className="label">Valor do risco</label>
                    <div className="input bg-bg-secondary font-semibold">
                      {formatBRL(valorRisco)}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ===== RESUMO ===== */}
          <div className="mt-6 p-4 rounded-lg bg-bg-secondary space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">Corte</span>
              <span>{formatBRL(valorCorteNum)}</span>
            </div>
            {cobrarRisco && (
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  Risco ({riscoMetrosNum.toLocaleString('pt-BR')} m ×{' '}
                  {formatBRL(riscoValorMetroNum)})
                </span>
                <span>{formatBRL(valorRisco)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-2 border-t border-border-light">
              <span className="font-semibold">Total a cobrar</span>
              <span className="font-serif text-xl font-bold text-accent">
                {formatBRL(totalGeral)}
              </span>
            </div>
          </div>

          <div className={`mt-4 grid gap-4 ${verFinanceiro ? 'sm:grid-cols-[1fr_200px]' : ''}`}>
            <div>
              <label className="label">Observação da cobrança</label>
              <input
                type="text"
                value={cobrancaObservacao}
                onChange={(e) => setCobrancaObservacao(e.target.value)}
                placeholder="Opcional"
                disabled={isSubmitting}
                className="input"
              />
            </div>
            {verFinanceiro && (
            <div>
              <label className="label">Vencimento</label>
              <input
                type="date"
                value={vencimento}
                onChange={(e) => setVencimento(e.target.value)}
                disabled={isSubmitting}
                className="input"
              />
            </div>
            )}
          </div>
        </motion.div>

        {/* ===== CONFERÊNCIA ===== */}
        <motion.div
          className="card p-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border-light">
            <FiUser className="w-4 h-4 text-accent" />
            <h2 className="font-serif text-lg font-semibold">Conferência</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Cortador responsável</label>
              <input
                type="text"
                name="cortadorResponsavel"
                value={form.cortadorResponsavel}
                onChange={handleChange}
                placeholder="Ex: Leo"
                disabled={isSubmitting}
                className="input"
              />
            </div>
            <div>
              <label className="label">Conferido por</label>
              <input
                type="text"
                name="conferidoPor"
                value={form.conferidoPor}
                onChange={handleChange}
                placeholder="Ex: Ester"
                disabled={isSubmitting}
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Observações</label>
              <textarea
                name="observacoes"
                value={form.observacoes}
                onChange={handleChange}
                rows={3}
                placeholder="Alguma observação adicional sobre este romaneio..."
                disabled={isSubmitting}
                className="input resize-y"
              />
            </div>
          </div>
        </motion.div>

        {/* ===== AÇÕES ===== */}
        <motion.div
          className="flex flex-col sm:flex-row gap-3 justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <button
            type="button"
            onClick={() => navigate('/romaneios')}
            disabled={isSubmitting}
            className="btn btn-outline"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary"
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Criando...
              </>
            ) : (
              <>
                <FiSave className="w-4 h-4" />
                Criar Romaneio
              </>
            )}
          </button>
        </motion.div>
      </form>
    </div>
  );
};
