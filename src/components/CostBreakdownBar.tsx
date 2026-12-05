import React from 'react';
import { formatEUR, formatPct } from '../utils/mortgageMath';

interface CostBreakdownBarProps {
  loanAmount: number;
  totalInterest: number;
  totalFees: number;
  taxDeduction: number;
  interestSaved: number;
}

export const CostBreakdownBar: React.FC<CostBreakdownBarProps> = ({
  loanAmount,
  totalInterest,
  totalFees,
  taxDeduction,
  interestSaved,
}) => {
  const gross = Math.max(1, loanAmount + totalInterest + totalFees);
  const pctLoan = (loanAmount / gross) * 100;
  const pctInterest = (totalInterest / gross) * 100;
  const pctFees = (totalFees / gross) * 100;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Anatomia del Costo Totale
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Incidenza di capitale, interessi e spese accessorie sull&apos;esborso complessivo
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            Esborso Lordo Totale
          </span>
          <span className="font-mono font-semibold text-base text-slate-900 dark:text-slate-100 tabular-nums">
            {formatEUR(gross)}
          </span>
        </div>
      </div>

      {/* Segmented proportion bar */}
      <div className="h-3 w-full rounded-md overflow-hidden flex bg-slate-100 dark:bg-slate-800">
        <div
          style={{ width: `${pctLoan}%` }}
          className="bg-emerald-500 h-full transition-all duration-300"
          title={`Capitale: ${formatEUR(loanAmount)}`}
        />
        <div
          style={{ width: `${pctInterest}%` }}
          className="bg-amber-500 h-full transition-all duration-300"
          title={`Interessi: ${formatEUR(totalInterest)}`}
        />
        <div
          style={{ width: `${pctFees}%` }}
          className="bg-slate-400 dark:bg-slate-500 h-full transition-all duration-300"
          title={`Oneri: ${formatEUR(totalFees)}`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
        <div className="flex items-center justify-between border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 pb-2 sm:pb-0 sm:pr-4">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 shrink-0" />
            <span>Capitale Rimborsato</span>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {formatEUR(loanAmount)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {formatPct(pctLoan, 1)}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 pb-2 sm:pb-0 sm:pr-4">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 shrink-0" />
            <span>Interessi Passivi</span>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {formatEUR(totalInterest)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {formatPct(pctInterest, 1)}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 dark:bg-slate-500 shrink-0" />
            <span>Oneri e Polizze</span>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {formatEUR(totalFees)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {formatPct(pctFees, 1)}
            </div>
          </div>
        </div>
      </div>

      {(taxDeduction > 0 || interestSaved > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          {taxDeduction > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400">
                Recupero IRPEF 19% stimato:
              </span>
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                -{formatEUR(taxDeduction)}
              </span>
            </div>
          )}
          {interestSaved > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400">
                Risparmio interessi da estinzioni extra:
              </span>
              <span className="font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                -{formatEUR(interestSaved)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
