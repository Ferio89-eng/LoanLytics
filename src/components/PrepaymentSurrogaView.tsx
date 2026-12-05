import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import type {
  MortgageAnalytics,
  MortgageInput,
  SurrogaOfferInput,
} from '../types/mortgage';
import {
  calculateSurrogaAnalysis,
  formatEUR,
  formatPct,
} from '../utils/mortgageMath';

interface PrepaymentSurrogaViewProps {
  mortgage: MortgageInput;
  analytics: MortgageAnalytics;
  onChange: (updated: MortgageInput) => void;
  onBackToOverview: () => void;
}

export const PrepaymentSurrogaView: React.FC<PrepaymentSurrogaViewProps> = ({
  mortgage,
  onBackToOverview,
}) => {
  const [surrogaOffer, setSurrogaOffer] = useState<SurrogaOfferInput>({
    newBankName: 'Crédit Agricole / BPER',
    newTan: Math.max(1.5, Number((mortgage.tan - 0.65).toFixed(2))),
    newDurationYears: Math.max(10, mortgage.durationYears - 5),
    newMonthlyIncassoFee: 0,
    newMonthlyInsurance: mortgage.monthlyInsurance,
    elapsedMonths: 36,
  });

  const surrogaResult = useMemo(
    () => calculateSurrogaAnalysis(mortgage, surrogaOffer),
    [mortgage, surrogaOffer]
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Analisi Surroga
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Portabilità a zero spese notarili, istruttoria e imposta sostitutiva (Legge Bersani 40/2007)
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToOverview}
          className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Torna alla Panoramica
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Left: Parametri Offerta Surroga */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-5">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              01. Parametri Nuova Offerta
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Inserisci le condizioni proposte dalla nuova banca e le rate già corrisposte
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Nuova Banca Proponente
              </label>
              <input
                type="text"
                value={surrogaOffer.newBankName}
                onChange={(e) =>
                  setSurrogaOffer({ ...surrogaOffer, newBankName: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Mesi già pagati sul mutuo attuale
              </label>
              <input
                type="number"
                min={0}
                max={Math.max(1, mortgage.durationYears * 12 - 12)}
                value={surrogaOffer.elapsedMonths}
                onChange={(e) =>
                  setSurrogaOffer({
                    ...surrogaOffer,
                    elapsedMonths: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Nuovo TAN Surroga (%)
              </label>
              <input
                type="number"
                min={0.2}
                max={12}
                step={0.05}
                value={surrogaOffer.newTan}
                onChange={(e) =>
                  setSurrogaOffer({
                    ...surrogaOffer,
                    newTan: Math.max(0.1, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Nuova Durata Residua (Anni)
              </label>
              <input
                type="number"
                min={5}
                max={35}
                value={surrogaOffer.newDurationYears}
                onChange={(e) =>
                  setSurrogaOffer({
                    ...surrogaOffer,
                    newDurationYears: Math.max(1, Number(e.target.value) || 10),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Incasso Rata Nuova Banca (€/mese)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={surrogaOffer.newMonthlyIncassoFee}
                onChange={(e) =>
                  setSurrogaOffer({
                    ...surrogaOffer,
                    newMonthlyIncassoFee: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Polizza Nuova (€/mese)
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={surrogaOffer.newMonthlyInsurance}
                onChange={(e) =>
                  setSurrogaOffer({
                    ...surrogaOffer,
                    newMonthlyInsurance: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Right: Verdetto e Confronto Numerico */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-5">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              02. Verdetto e Convenienza Finanziaria
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Confronto tra debito residuo originario e nuovo piano presso {surrogaOffer.newBankName}
            </p>
          </div>

          <div
            className={`p-4 rounded-lg border ${
              surrogaResult.isConvenient
                ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70'
                : 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800/70'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {surrogaResult.isConvenient ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
                <span
                  className={`text-xs font-semibold ${
                    surrogaResult.isConvenient
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {surrogaResult.isConvenient
                    ? 'Surroga Finanziariamente Conveniente'
                    : 'Surroga Non Conveniente alle Condizioni Attuali'}
                </span>
              </div>
              <span
                className={`font-mono text-base font-bold tabular-nums ${
                  surrogaResult.isConvenient
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {surrogaResult.netSavings >= 0 ? '+' : ''}
                {formatEUR(surrogaResult.netSavings)}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
              Capitale residuo surrogato al mese {surrogaOffer.elapsedMonths}:{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-200">
                {formatEUR(surrogaResult.remainingBalanceAtSwitch)}
              </strong>{' '}
              ({surrogaResult.oldRemainingMonths} rate residue sul mutuo originario).
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Rata Attuale</span>
              <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5 block">
                {formatEUR(surrogaResult.oldCurrentInstallment, 2)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Nuova Rata</span>
              <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5 block">
                {formatEUR(surrogaResult.newInstallment, 2)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Delta Mensile</span>
              <span
                className={`font-mono text-sm font-semibold tabular-nums mt-0.5 block ${
                  surrogaResult.monthlyDelta <= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {surrogaResult.monthlyDelta > 0 ? '+' : ''}
                {formatEUR(surrogaResult.monthlyDelta, 2)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Nuovo TAEG</span>
              <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5 block">
                {formatPct(surrogaResult.newTaeg)}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">
                Interessi Residui Attuali
              </span>
              <span className="font-mono font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                {formatEUR(surrogaResult.oldRemainingInterest)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">
                Interessi Totali Surroga
              </span>
              <span className="font-mono font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatEUR(surrogaResult.newTotalInterest)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
