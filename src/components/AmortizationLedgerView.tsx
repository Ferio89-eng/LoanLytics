import React, { useMemo, useState } from 'react';
import { ArrowLeft, Download, Search } from 'lucide-react';
import type { MortgageAnalytics, MortgageInput } from '../types/mortgage';
import { exportScheduleCSV, formatEUR, formatPct } from '../utils/mortgageMath';

interface AmortizationLedgerViewProps {
  mortgage: MortgageInput;
  analytics: MortgageAnalytics;
  onBackToOverview: () => void;
}

type LedgerMode = 'monthly' | 'annual';

export const AmortizationLedgerView: React.FC<AmortizationLedgerViewProps> = ({
  mortgage,
  analytics,
  onBackToOverview,
}) => {
  const [mode, setMode] = useState<LedgerMode>('monthly');
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('all');

  const years = useMemo(() => {
    const set = new Set<number>();
    analytics.schedule.forEach((r) => set.add(r.calendarYear));
    return Array.from(set);
  }, [analytics.schedule]);

  const filteredMonthly = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analytics.schedule.filter((r) => {
      if (yearFilter !== 'all' && r.calendarYear !== Number(yearFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        String(r.month).includes(q) ||
        r.dateLabel.toLowerCase().includes(q) ||
        String(r.calendarYear).includes(q)
      );
    });
  }, [analytics.schedule, searchQuery, yearFilter]);

  return (
    <div className="flex flex-col gap-5">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Piano di Ammortamento Analitico
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {mortgage.name} · {analytics.effectiveMonths} rate totali · Totale interessi{' '}
            <span className="font-mono">{formatEUR(analytics.totalInterest)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToOverview}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Torna alla Panoramica
          </button>
          <button
            type="button"
            onClick={() => exportScheduleCSV(mortgage.name, analytics.schedule)}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Esporta CSV
          </button>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 self-start">
          <button
            type="button"
            onClick={() => setMode('monthly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'monthly'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Dettaglio Mensile ({analytics.schedule.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('annual')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'annual'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Riepilogo Annuale ({analytics.annualSummary.length})
          </button>
        </div>

        {mode === 'monthly' && (
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cerca rata o mese..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 w-44"
              />
            </div>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Filtra per anno"
              className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
            >
              <option value="all">Tutti gli anni</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* High-density Ledger Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          {mode === 'monthly' ? (
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-3 text-left font-medium">Rata</th>
                  <th className="py-2.5 px-3 text-left font-medium">Scadenza</th>
                  <th className="py-2.5 px-3 text-right font-medium">TAN</th>
                  <th className="py-2.5 px-3 text-right font-medium">Debito Iniziale</th>
                  <th className="py-2.5 px-3 text-right font-medium">Rata</th>
                  <th className="py-2.5 px-3 text-right font-medium">Capitale</th>
                  <th className="py-2.5 px-3 text-right font-medium">Interessi</th>
                  <th className="py-2.5 px-3 text-right font-medium">Extra</th>
                  <th className="py-2.5 px-3 text-right font-medium">Oneri</th>
                  <th className="py-2.5 px-3 text-right font-medium">Debito Residuo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                {filteredMonthly.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-8 text-center font-sans text-slate-500 dark:text-slate-400"
                    >
                      Nessuna rata corrisponde ai filtri selezionati.
                    </td>
                  </tr>
                ) : (
                  filteredMonthly.map((row) => {
                    const isCrossover = analytics.crossoverMonth === row.month;
                    return (
                      <tr
                        key={row.month}
                        className={`transition-colors ${
                          isCrossover
                            ? 'bg-emerald-50/60 dark:bg-emerald-950/25'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-2 px-3 text-left text-slate-500 dark:text-slate-400">
                          <span>#{row.month}</span>
                          {isCrossover && (
                            <span className="ml-2 font-sans text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Sorpasso
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-left font-sans text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {row.dateLabel}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-300">
                          {formatPct(row.rateApplied)}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-500 dark:text-slate-400">
                          {formatEUR(row.openingBalance, 2)}
                        </td>
                        <td className="py-2 px-3 text-right font-medium text-slate-900 dark:text-slate-100">
                          {formatEUR(row.scheduledInstallment, 2)}
                        </td>
                        <td className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400">
                          {formatEUR(row.principal, 2)}
                        </td>
                        <td className="py-2 px-3 text-right text-amber-600 dark:text-amber-400">
                          {formatEUR(row.interest, 2)}
                        </td>
                        <td className="py-2 px-3 text-right text-sky-600 dark:text-sky-400">
                          {row.extraPayment > 0 ? formatEUR(row.extraPayment, 2) : '—'}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-500 dark:text-slate-400">
                          {row.fees > 0 ? formatEUR(row.fees, 2) : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold text-slate-900 dark:text-white">
                          {formatEUR(row.closingBalance, 2)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-3 text-left font-medium">Anno</th>
                  <th className="py-2.5 px-3 text-right font-medium">Capitale Pagato</th>
                  <th className="py-2.5 px-3 text-right font-medium">Interessi Pagati</th>
                  <th className="py-2.5 px-3 text-right font-medium">Estinzioni Extra</th>
                  <th className="py-2.5 px-3 text-right font-medium">Oneri</th>
                  <th className="py-2.5 px-3 text-right font-medium">Detrazione IRPEF 19%</th>
                  <th className="py-2.5 px-3 text-right font-medium">Uscita Annua</th>
                  <th className="py-2.5 px-3 text-right font-medium">Debito Fine Anno</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                {analytics.annualSummary.map((yr) => (
                  <tr
                    key={yr.yearIndex}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 text-left text-slate-900 dark:text-slate-100 font-semibold">
                      {yr.calendarYear}{' '}
                      <span className="text-slate-400 font-normal">
                        · Anno {yr.yearIndex}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400">
                      {formatEUR(yr.principalPaid)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-amber-600 dark:text-amber-400">
                      {formatEUR(yr.interestPaid)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-sky-600 dark:text-sky-400">
                      {yr.extraPaid > 0 ? formatEUR(yr.extraPaid) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500 dark:text-slate-400">
                      {formatEUR(yr.feesPaid)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400">
                      {yr.taxCredit > 0 ? `-${formatEUR(yr.taxCredit)}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-slate-900 dark:text-white">
                      {formatEUR(yr.totalOutflow)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900 dark:text-white">
                      {formatEUR(yr.endingBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
