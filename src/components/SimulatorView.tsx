import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type {
  AmortizationType,
  LumpSumPayment,
  MortgageInput,
  PrepaymentStrategy,
  RateType,
} from '../types/mortgage';
import {
  calculateMortgageAnalytics,
  formatEUR,
  formatPct,
} from '../utils/mortgageMath';

interface SimulatorViewProps {
  mortgage: MortgageInput;
  allMortgages: MortgageInput[];
  onChange: (updated: MortgageInput) => void;
  onSelectMortgage: (id: string) => void;
  onBackToOverview: () => void;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  mortgage,
  allMortgages,
  onChange,
  onSelectMortgage,
  onBackToOverview,
}) => {
  const [newLumpMonth, setNewLumpMonth] = useState(24);
  const [newLumpAmount, setNewLumpAmount] = useState(10000);
  const [newLumpLabel, setNewLumpLabel] = useState('Versamento extra');

  const analytics = useMemo(() => calculateMortgageAnalytics(mortgage), [mortgage]);

  const addLumpSum = () => {
    if (newLumpAmount <= 0 || newLumpMonth < 1) return;
    const item: LumpSumPayment = {
      id: `lp-${Date.now()}`,
      month: Math.min(mortgage.durationYears * 12, Math.round(newLumpMonth)),
      amount: Math.round(newLumpAmount),
      label: newLumpLabel.trim() || 'Versamento una tantum',
    };
    onChange({
      ...mortgage,
      lumpSumPayments: [...mortgage.lumpSumPayments, item].sort(
        (a, b) => a.month - b.month
      ),
    });
  };

  const removeLumpSum = (id: string) => {
    onChange({
      ...mortgage,
      lumpSumPayments: mortgage.lumpSumPayments.filter((lp) => lp.id !== id),
    });
  };

  const totalExtraCapital = analytics.schedule.reduce(
    (s, r) => s + r.extraPayment,
    0
  );
  const netYieldEquivalent = mortgage.tan;
  const grossBtpEquivalent = netYieldEquivalent / (1 - 0.125);

  const comparisonList = useMemo(
    () =>
      allMortgages.map((m) => ({
        input: m,
        analytics: calculateMortgageAnalytics(m),
      })),
    [allMortgages]
  );

  const updateField = <K extends keyof MortgageInput>(
    key: K,
    value: MortgageInput[K]
  ) => {
    onChange({ ...mortgage, [key]: value });
  };

  const applyLtvPreset = (ltvPct: number) => {
    const newLoan = Math.round((mortgage.propertyValue * ltvPct) / 100);
    updateField('loanAmount', newLoan);
  };

  const currentLtv =
    mortgage.propertyValue > 0
      ? (mortgage.loanAmount / mortgage.propertyValue) * 100
      : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Parametri Mutuo
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configura capitale, durata, tasso, ammortamento e spese accessorie per calcolare il TAEG reale in tempo reale
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <div className="text-left sm:text-right font-mono tabular-nums">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Rata Mensile · TAEG Reale
            </span>
            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {formatEUR(analytics.firstInstallment, 2)} · {formatPct(analytics.taeg)}
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToOverview}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Torna alla Panoramica
          </button>
        </div>
      </div>

      {/* Parameter Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Dati Immobile & Capitale */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            01. Immobile e Capitale Finanziato
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Nome Simulazione / Etichetta
            </label>
            <input
              type="text"
              value={mortgage.name}
              onChange={(e) => updateField('name', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Istituto / Banca
              </label>
              <input
                type="text"
                value={mortgage.bankName}
                onChange={(e) => updateField('bankName', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Data Decorrenza
              </label>
              <input
                type="month"
                value={mortgage.startDate}
                onChange={(e) => updateField('startDate', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Valore Immobile (€)
            </label>
            <input
              type="number"
              min={10000}
              step={5000}
              value={mortgage.propertyValue}
              onChange={(e) =>
                updateField('propertyValue', Math.max(1000, Number(e.target.value) || 0))
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Importo Mutuo (€)
              </label>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                LTV {formatPct(currentLtv, 1)}
              </span>
            </div>
            <input
              type="number"
              min={5000}
              step={1000}
              value={mortgage.loanAmount}
              onChange={(e) =>
                updateField('loanAmount', Math.max(1000, Number(e.target.value) || 0))
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            <div className="flex items-center gap-1.5 mt-2">
              {[50, 70, 80, 95].map((ltv) => (
                <button
                  key={ltv}
                  type="button"
                  onClick={() => applyLtvPreset(ltv)}
                  className="flex-1 py-1 text-[11px] font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  LTV {ltv}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Durata (Anni)
              </label>
              <span className="text-xs font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {mortgage.durationYears} anni ({mortgage.durationYears * 12} rate)
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={40}
              step={1}
              value={mortgage.durationYears}
              onChange={(e) => updateField('durationYears', Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-0.5">
              <span>5a</span>
              <span>15a</span>
              <span>25a</span>
              <span>30a</span>
              <span>40a</span>
            </div>
          </div>
        </div>

        {/* Column 2: Tasso & Struttura Ammortamento */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            02. Struttura Tasso e Piano
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Tipologia di Tasso
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
              {(['fisso', 'variabile', 'misto'] as RateType[]).map((rt) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => updateField('rateType', rt)}
                  className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    mortgage.rateType === rt
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {rt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Tipo di Ammortamento
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
              {(['francese', 'italiana'] as AmortizationType[]).map((at) => (
                <button
                  key={at}
                  type="button"
                  onClick={() => updateField('amortizationType', at)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    mortgage.amortizationType === at
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {at === 'francese' ? 'Francese (Rata fissa)' : 'Italiano (Capitale fisso)'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {mortgage.rateType === 'misto' ? 'TAN Periodo Fisso (%)' : 'TAN Annuo (%)'}
              </label>
              <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatPct(mortgage.tan, 2)}
              </span>
            </div>
            <input
              type="number"
              min={0.1}
              max={15}
              step={0.05}
              value={mortgage.tan}
              onChange={(e) =>
                updateField('tan', Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {mortgage.rateType === 'misto' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Anni Tasso Fisso
                </label>
                <input
                  type="number"
                  min={1}
                  max={mortgage.durationYears - 1}
                  value={mortgage.fixedYearsForMixed ?? 5}
                  onChange={(e) =>
                    updateField('fixedYearsForMixed', Math.max(1, Number(e.target.value) || 5))
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  TAN Variabile (%)
                </label>
                <input
                  type="number"
                  min={0.1}
                  max={15}
                  step={0.05}
                  value={mortgage.variableTanAfterFixed ?? mortgage.tan}
                  onChange={(e) =>
                    updateField('variableTanAfterFixed', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {mortgage.rateType !== 'fisso' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Shock Euribor Simulato
                </label>
                <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  {mortgage.rateShockBps > 0 ? `+${mortgage.rateShockBps}` : mortgage.rateShockBps} bps
                </span>
              </div>
              <input
                type="range"
                min={-150}
                max={300}
                step={25}
                value={mortgage.rateShockBps}
                onChange={(e) => updateField('rateShockBps', Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Parametro Indice / Spread
            </label>
            <input
              type="text"
              value={mortgage.referenceIndex}
              onChange={(e) => updateField('referenceIndex', e.target.value)}
              placeholder="es. IRS 25Y + 0,45%"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
        </div>

        {/* Column 3: Costi Accessori, Fisco e Reddito */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            03. Spese Accessorie, Fisco e Reddito
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Istruttoria (€)
              </label>
              <input
                type="number"
                min={0}
                step={50}
                value={mortgage.istruttoriaFee}
                onChange={(e) =>
                  updateField('istruttoriaFee', Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Perizia (€)
              </label>
              <input
                type="number"
                min={0}
                step={20}
                value={mortgage.periziaFee}
                onChange={(e) =>
                  updateField('periziaFee', Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Incasso Rata (€/mese)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={mortgage.monthlyIncassoFee}
                onChange={(e) =>
                  updateField('monthlyIncassoFee', Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Polizza Scoppio (€/mese)
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={mortgage.monthlyInsurance}
                onChange={(e) =>
                  updateField('monthlyInsurance', Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Reddito Netto Mensile Nucleo (€)
            </label>
            <input
              type="number"
              min={500}
              step={100}
              value={mortgage.netMonthlyIncome}
              onChange={(e) =>
                updateField('netMonthlyIncome', Math.max(500, Number(e.target.value) || 0))
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">
                Agevolazione Prima Casa (Imposta 0,25%)
              </span>
              <input
                type="checkbox"
                checked={mortgage.isPrimaCasa}
                onChange={(e) => updateField('isPrimaCasa', e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">
                Detrazione IRPEF 19% Interessi (max 4.000 €/a)
              </span>
              <input
                type="checkbox"
                checked={mortgage.taxDeductibleInterests}
                onChange={(e) => updateField('taxDeductibleInterests', e.target.checked)}
                disabled={!mortgage.isPrimaCasa}
                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer disabled:opacity-40"
              />
            </label>
          </div>
        </div>
      </div>

      {/* 04. Simulatore Estinzione Anticipata */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              04. Simulatore Estinzione Anticipata
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Rendimento garantito netto equivalente:{' '}
              <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                {formatPct(netYieldEquivalent)}
              </strong>{' '}
              (pari a BTP lordo {formatPct(grossBtpEquivalent)})
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs shrink-0">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Interessi Risparmiati
              </span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatEUR(analytics.interestSaved)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Mesi Tagliati
              </span>
              <span className="font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                {analytics.monthsSaved} mesi
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Extra Versati
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {formatEUR(totalExtraCapital)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Strategy + Monthly Extra */}
          <div className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Effetto dell&apos;estinzione parziale
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                {(
                  [
                    { id: 'riduzione_durata', label: 'Riduci Durata (Max Risparmio)' },
                    { id: 'riduzione_rata', label: 'Riduci Rata Mensile' },
                  ] as { id: PrepaymentStrategy; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChange({ ...mortgage, prepaymentStrategy: opt.id })
                    }
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                      mortgage.prepaymentStrategy === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Quota Capitale Extra Ricorrente (€/mese)
                </label>
                <span className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                  +{formatEUR(mortgage.extraMonthlyPayment)}/mese
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1500}
                step={25}
                value={mortgage.extraMonthlyPayment}
                onChange={(e) =>
                  onChange({
                    ...mortgage,
                    extraMonthlyPayment: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-0.5">
                <span>0 €</span>
                <span>300 €</span>
                <span>600 €</span>
                <span>1.000 €</span>
                <span>1.500 €</span>
              </div>
            </div>
          </div>

          {/* Right: Lump sums */}
          <div className="flex flex-col gap-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Versamenti Aggiuntivi Una Tantum
            </label>

            <div className="grid grid-cols-12 gap-2 mb-1">
              <div className="col-span-3">
                <input
                  type="number"
                  min={1}
                  max={mortgage.durationYears * 12}
                  value={newLumpMonth}
                  onChange={(e) => setNewLumpMonth(Number(e.target.value))}
                  placeholder="Mese"
                  aria-label="Mese versamento"
                  className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400 block mt-0.5">Mese #</span>
              </div>
              <div className="col-span-4">
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={newLumpAmount}
                  onChange={(e) => setNewLumpAmount(Number(e.target.value))}
                  placeholder="Importo €"
                  aria-label="Importo versamento"
                  className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400 block mt-0.5">Importo (€)</span>
              </div>
              <div className="col-span-5 flex items-start gap-2">
                <div className="flex-1">
                  <input
                    type="text"
                    value={newLumpLabel}
                    onChange={(e) => setNewLumpLabel(e.target.value)}
                    placeholder="Nota"
                    aria-label="Descrizione versamento"
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Causale</span>
                </div>
                <button
                  type="button"
                  onClick={addLumpSum}
                  className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1 text-xs font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi
                </button>
              </div>
            </div>

            {mortgage.lumpSumPayments.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                {mortgage.lumpSumPayments.map((lp) => (
                  <div
                    key={lp.id}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        Mese {lp.month}
                      </span>
                      <span className="text-slate-800 dark:text-slate-200 font-medium">
                        {lp.label || 'Versamento extra'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                        {formatEUR(lp.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeLumpSum(lp.id)}
                        className="text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                        aria-label="Rimuovi versamento"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Nessun versamento una tantum inserito.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Portfolio Scenario Comparison Matrix */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Matrice di Confronto Scenari Salvati
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Confronto quantitativo diretto tra tutti i mutui presenti nel tuo portafoglio
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-2 text-left font-medium">Mutuo / Banca</th>
                <th className="py-2.5 px-2 text-right font-medium">Importo</th>
                <th className="py-2.5 px-2 text-right font-medium">Durata</th>
                <th className="py-2.5 px-2 text-right font-medium">TAN</th>
                <th className="py-2.5 px-2 text-right font-medium">TAEG Reale</th>
                <th className="py-2.5 px-2 text-right font-medium">Rata Iniziale</th>
                <th className="py-2.5 px-2 text-right font-medium">Rata / Reddito</th>
                <th className="py-2.5 px-2 text-right font-medium">Interessi Totali</th>
                <th className="py-2.5 px-2 text-right font-medium">Costo Netto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
              {comparisonList.map(({ input, analytics: a }) => {
                const isSelected = input.id === mortgage.id;
                return (
                  <tr
                    key={input.id}
                    onClick={() => onSelectMortgage(input.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/25'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-2 text-left font-sans">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {input.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {input.bankName} · {input.rateType}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right text-slate-800 dark:text-slate-200">
                      {formatEUR(input.loanAmount)}
                    </td>
                    <td className="py-3 px-2 text-right text-slate-600 dark:text-slate-300">
                      {input.durationYears}a
                    </td>
                    <td className="py-3 px-2 text-right text-slate-700 dark:text-slate-300">
                      {formatPct(input.tan)}
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatPct(a.taeg)}
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-900 dark:text-white">
                      {formatEUR(a.firstInstallment, 2)}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span
                        className={
                          a.dtiRatio > 33
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {formatPct(a.dtiRatio, 1)}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right text-amber-600 dark:text-amber-400">
                      {formatEUR(a.totalInterest)}
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-900 dark:text-white">
                      {formatEUR(a.totalCostNetTax)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
