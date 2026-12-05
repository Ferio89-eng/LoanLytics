import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import type { MortgageAnalytics, MortgageInput } from '../types/mortgage';
import {
  formatEUR,
  formatPct,
  generateStressTestPoints,
} from '../utils/mortgageMath';
import { CashFlowChart } from './CashFlowChart';
import { CostBreakdownBar } from './CostBreakdownBar';
import { StressTestChart } from './StressTestChart';

interface OverviewViewProps {
  mortgage: MortgageInput;
  analytics: MortgageAnalytics;
  onNavigate: (
    tab: 'overview' | 'simulator' | 'prepayment' | 'ledger' | 'portfolio'
  ) => void;
  onRename: (newName: string) => void;
  onDelete: () => void;
}

const RATE_TYPE_LABELS: Record<MortgageInput['rateType'], string> = {
  fisso: 'Tasso Fisso',
  variabile: 'Tasso Variabile',
  misto: 'Tasso Misto',
};

export const OverviewView: React.FC<OverviewViewProps> = ({
  mortgage,
  analytics,
  onNavigate,
  onRename,
  onDelete,
}) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftName, setDraftName] = useState(mortgage.name);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setIsRenaming(false);
    setConfirmDelete(false);
    setDraftName(mortgage.name);
  }, [mortgage.id, mortgage.name]);
  const stressPoints = generateStressTestPoints(mortgage);
  const hasPrepayments =
    mortgage.extraMonthlyPayment > 0 ||
    mortgage.lumpSumPayments.some((lp) => lp.amount > 0);

  const dtiStatus =
    analytics.dtiRatio <= 30
      ? { label: 'Sostenibile', tone: 'text-emerald-600 dark:text-emerald-400', Icon: CheckCircle2 }
      : analytics.dtiRatio <= 36
      ? { label: 'Attenzione', tone: 'text-amber-600 dark:text-amber-400', Icon: AlertTriangle }
      : { label: 'Elevato', tone: 'text-rose-600 dark:text-rose-400', Icon: AlertTriangle };

  const DtiIcon = dtiStatus.Icon;
  const upcomingRows = analytics.schedule.slice(0, 6);

  return (
    <div className="flex flex-col gap-6">
      {/* Header Metadata Strip (Zero-pill discipline) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {mortgage.bankName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{RATE_TYPE_LABELS[mortgage.rateType]}</span>
            <span aria-hidden="true">·</span>
            <span>
              Ammortamento{' '}
              {mortgage.amortizationType === 'francese' ? 'Francese' : 'Italiano'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{mortgage.isPrimaCasa ? 'Prima Casa (0,25%)' : 'Altro Immobile (2,00%)'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              LTV {formatPct(analytics.ltv, 1)}
            </span>
          </div>
          {isRenaming ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onRename(draftName);
                setIsRenaming(false);
              }}
              className="mt-1.5 flex items-center gap-2 max-w-lg"
            >
              <input
                type="text"
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsRenaming(false);
                }}
                aria-label="Nuovo nome mutuo"
                className="flex-1 min-w-0 px-3 py-1.5 text-lg font-bold rounded-lg border border-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none"
              />
              <button
                type="submit"
                title="Salva nome"
                aria-label="Salva nome"
                className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shrink-0"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsRenaming(false)}
                title="Annulla"
                aria-label="Annulla"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 mt-1.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {mortgage.name}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setDraftName(mortgage.name);
                  setIsRenaming(true);
                }}
                title="Rinomina mutuo"
                aria-label="Rinomina mutuo"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Parametro di riferimento: {mortgage.referenceIndex || 'Personalizzato'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {confirmDelete ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs">
              <span className="text-rose-700 dark:text-rose-300 font-medium">
                Eliminare questo mutuo?
              </span>
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  setConfirmDelete(false);
                }}
                className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-medium cursor-pointer whitespace-nowrap"
              >
                Conferma
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Annulla
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              title="Elimina questo mutuo"
              aria-label="Elimina questo mutuo"
              className="p-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Modifica Parametri
          </button>
          <button
            type="button"
            onClick={() => onNavigate('prepayment')}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
          >
            <TrendingDown className="w-3.5 h-3.5" />
            Analisi Surroga
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            Rata Mensile Iniziale
          </span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatEUR(analytics.firstInstallment, 2)}
          </div>
          <div className={`mt-2 flex items-center gap-1.5 text-xs ${dtiStatus.tone}`}>
            <DtiIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono tabular-nums">
              {formatPct(analytics.dtiRatio, 1)}
            </span>
            <span>su reddito · {dtiStatus.label}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            TAEG Effettivo Reale
          </span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatPct(analytics.taeg, 2)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            TAN {formatPct(mortgage.tan, 2)} · Spread costi{' '}
            +{formatPct(Math.max(0, analytics.taeg - mortgage.tan), 2)}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            Interessi Totali ({analytics.effectiveMonths} rate)
          </span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {formatEUR(analytics.totalInterest)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {analytics.interestSaved > 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-mono">
                -{formatEUR(analytics.interestSaved)} risparmiati
              </span>
            ) : (
              <span>
                Netti IRPEF:{' '}
                <strong className="font-mono text-slate-700 dark:text-slate-200">
                  {formatEUR(analytics.totalInterest - analytics.totalTaxDeduction)}
                </strong>
              </span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            Durata Effettiva & Sorpasso
          </span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {(analytics.effectiveMonths / 12).toFixed(1).replace('.', ',')} anni
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {analytics.monthsSaved > 0 ? (
              <>
                <span className="text-sky-600 dark:text-sky-400 font-mono">
                  -{analytics.monthsSaved} mesi vs {mortgage.durationYears}a
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Sorpasso capitale al mese{' '}
                  <strong className="font-mono text-slate-700 dark:text-slate-200">
                    {analytics.crossoverMonth ?? '—'}
                  </strong>
                </span>
              </>
            ) : (
              <span>
                Sorpasso capitale al mese{' '}
                <strong className="font-mono text-slate-700 dark:text-slate-200">
                  {analytics.crossoverMonth ?? '—'}
                </strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Chart Card */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
        <CashFlowChart
          annualSummary={analytics.annualSummary}
          loanAmount={mortgage.loanAmount}
          hasPrepayments={hasPrepayments}
        />
      </div>

      {/* 2-Column Analytical Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Cost Anatomy & Milestones */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
          <CostBreakdownBar
            loanAmount={mortgage.loanAmount}
            totalInterest={analytics.totalInterest}
            totalFees={analytics.totalUpfrontFees + analytics.totalRecurringFees}
            taxDeduction={analytics.totalTaxDeduction}
            interestSaved={analytics.interestSaved}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Metriche Contrattuali e Traguardi
            </h4>
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-6 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Valore Immobile</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatEUR(mortgage.propertyValue)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Capitale Mutuo</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatEUR(mortgage.loanAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Spese Iniziali + Imposta</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatEUR(analytics.totalUpfrontFees)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Oneri Mensili Totali</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatEUR(analytics.totalRecurringFees)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Dimezzamento Debito</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {analytics.halfDebtMonth
                    ? `Mese ${analytics.halfDebtMonth} (${(
                        analytics.halfDebtMonth / 12
                      ).toFixed(1)}a)`
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Costo Netto Post-IRPEF</span>
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatEUR(analytics.totalCostNetTax)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stress Test Chart */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4">
          <StressTestChart
            points={stressPoints}
            netMonthlyIncome={mortgage.netMonthlyIncome}
          />
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Reddito netto mensile dichiarato:{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-200 tabular-nums">
                {formatEUR(mortgage.netMonthlyIncome)}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Confronta scenari
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Upcoming Installments Preview Table */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Prossime Scadenze Piano di Ammortamento
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Prime 6 rate mensili dettagliate con quote capitale, interessi ed eventuali extra
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ledger')}
            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            Vedi piano completo
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-2 text-left font-medium">Rata</th>
                <th className="py-2.5 px-2 text-left font-medium">Scadenza</th>
                <th className="py-2.5 px-2 text-right font-medium">TAN</th>
                <th className="py-2.5 px-2 text-right font-medium">Quota Capitale</th>
                <th className="py-2.5 px-2 text-right font-medium">Quota Interessi</th>
                <th className="py-2.5 px-2 text-right font-medium">Extra</th>
                <th className="py-2.5 px-2 text-right font-medium">Uscita Totale</th>
                <th className="py-2.5 px-2 text-right font-medium">Debito Residuo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
              {upcomingRows.map((row) => (
                <tr
                  key={row.month}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-2.5 px-2 text-left text-slate-500 dark:text-slate-400">
                    #{row.month}
                  </td>
                  <td className="py-2.5 px-2 text-left font-sans text-slate-800 dark:text-slate-200">
                    {row.dateLabel}
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-300">
                    {formatPct(row.rateApplied)}
                  </td>
                  <td className="py-2.5 px-2 text-right text-emerald-600 dark:text-emerald-400">
                    {formatEUR(row.principal, 2)}
                  </td>
                  <td className="py-2.5 px-2 text-right text-amber-600 dark:text-amber-400">
                    {formatEUR(row.interest, 2)}
                  </td>
                  <td className="py-2.5 px-2 text-right text-sky-600 dark:text-sky-400">
                    {row.extraPayment > 0 ? formatEUR(row.extraPayment, 2) : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-semibold text-slate-900 dark:text-white">
                    {formatEUR(row.totalOutflow, 2)}
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-700 dark:text-slate-300">
                    {formatEUR(row.closingBalance, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
