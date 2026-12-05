import React, { useMemo, useState } from 'react';
import type { AnnualSummaryRow } from '../types/mortgage';
import { formatEUR } from '../utils/mortgageMath';

interface CashFlowChartProps {
  annualSummary: AnnualSummaryRow[];
  loanAmount: number;
  hasPrepayments: boolean;
}

type ChartMode = 'flows' | 'balance';

export const CashFlowChart: React.FC<CashFlowChartProps> = ({
  annualSummary,
  loanAmount,
  hasPrepayments,
}) => {
  const [mode, setMode] = useState<ChartMode>('flows');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 820;
  const height = 290;
  const padLeft = 64;
  const padRight = 20;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxFlow = useMemo(() => {
    const m = annualSummary.reduce((acc, r) => {
      const tot = r.principalPaid + r.interestPaid + r.extraPaid;
      return tot > acc ? tot : acc;
    }, 0);
    return m > 0 ? m * 1.12 : 10000;
  }, [annualSummary]);

  const maxBalance = Math.max(loanAmount, 1);

  const yTicks = useMemo(() => {
    const top = mode === 'flows' ? maxFlow : maxBalance;
    return [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
      frac,
      val: top * frac,
      y: padTop + plotH * (1 - frac),
    }));
  }, [mode, maxFlow, maxBalance, plotH]);

  const activeRow =
    hoveredIdx !== null && annualSummary[hoveredIdx]
      ? annualSummary[hoveredIdx]
      : annualSummary[0] ?? null;

  const balancePoints = useMemo(() => {
    if (annualSummary.length === 0) return '';
    return annualSummary
      .map((r, i) => {
        const x =
          annualSummary.length === 1
            ? padLeft + plotW / 2
            : padLeft + (i / (annualSummary.length - 1)) * plotW;
        const y = padTop + plotH * (1 - r.endingBalance / maxBalance);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [annualSummary, maxBalance, plotH, plotW]);

  const baselineBalancePoints = useMemo(() => {
    if (!hasPrepayments || annualSummary.length === 0) return '';
    return annualSummary
      .map((r, i) => {
        const x =
          annualSummary.length === 1
            ? padLeft + plotW / 2
            : padLeft + (i / (annualSummary.length - 1)) * plotW;
        const y = padTop + plotH * (1 - r.baselineEndingBalance / maxBalance);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [annualSummary, hasPrepayments, maxBalance, plotH, plotW]);

  if (annualSummary.length === 0) {
    return (
      <div className="h-72 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Nessun dato di flusso disponibile.
      </div>
    );
  }

  const barStep = plotW / annualSummary.length;
  const barWidth = Math.max(6, Math.min(26, barStep * 0.64));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Flussi Annuali e Profilo di Ammortamento
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ripartizione annua tra quota capitale, quota interessi ed estinzioni anticipate
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('flows')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'flows'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Flussi Annuali
          </button>
          <button
            type="button"
            onClick={() => setMode('balance')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'balance'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Debito Residuo
          </button>
        </div>
      </div>

      {/* Live readout bar for hovered or selected year */}
      {activeRow && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">
              {hoveredIdx !== null ? 'Anno selezionato' : 'Primo anno'}
            </span>
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {activeRow.calendarYear} · Anno {activeRow.yearIndex}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-emerald-500 inline-block" />
              Quota Capitale
            </span>
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatEUR(activeRow.principalPaid)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-amber-500 inline-block" />
              Quota Interessi
            </span>
            <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
              {formatEUR(activeRow.interestPaid)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-sky-500 inline-block" />
              Estinzioni Extra
            </span>
            <span className="font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
              {formatEUR(activeRow.extraPaid)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">
              Debito Residuo Fine Anno
            </span>
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatEUR(activeRow.endingBalance)}
            </span>
          </div>
        </div>
      )}

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Grafico flussi annuali mutuo"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {/* Horizontal Grid Lines */}
          {yTicks.map((t) => (
            <g key={t.frac}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={t.y}
                y2={t.y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="1"
                strokeDasharray={t.frac === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={t.y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {t.val >= 1000
                  ? `${Math.round(t.val / 1000)}k`
                  : `${Math.round(t.val)}`}
              </text>
            </g>
          ))}

          {mode === 'flows' ? (
            <g>
              {annualSummary.map((row, idx) => {
                const cx = padLeft + barStep * idx + barStep / 2;
                const x = cx - barWidth / 2;
                const hPrincipal = (row.principalPaid / maxFlow) * plotH;
                const hInterest = (row.interestPaid / maxFlow) * plotH;
                const hExtra = (row.extraPaid / maxFlow) * plotH;

                const yPrincipal = padTop + plotH - hPrincipal;
                const yInterest = yPrincipal - hInterest;
                const yExtra = yInterest - hExtra;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={row.yearIndex}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    className="cursor-pointer"
                  >
                    {/* Invisible hover hit area */}
                    <rect
                      x={padLeft + barStep * idx}
                      y={padTop}
                      width={barStep}
                      height={plotH}
                      fill="transparent"
                    />
                    {isHovered && (
                      <rect
                        x={padLeft + barStep * idx + 1}
                        y={padTop}
                        width={Math.max(1, barStep - 2)}
                        height={plotH}
                        className="fill-slate-200/40 dark:fill-slate-800/60"
                        rx={3}
                      />
                    )}
                    {/* Principal */}
                    <rect
                      x={x}
                      y={yPrincipal}
                      width={barWidth}
                      height={Math.max(0, hPrincipal)}
                      className={
                        isHovered ? 'fill-emerald-400' : 'fill-emerald-500/90'
                      }
                      rx={1.5}
                    />
                    {/* Interest */}
                    <rect
                      x={x}
                      y={yInterest}
                      width={barWidth}
                      height={Math.max(0, hInterest)}
                      className={
                        isHovered ? 'fill-amber-400' : 'fill-amber-500/85'
                      }
                      rx={1.5}
                    />
                    {/* Extra prepayments */}
                    {hExtra > 0.5 && (
                      <rect
                        x={x}
                        y={yExtra}
                        width={barWidth}
                        height={hExtra}
                        className={isHovered ? 'fill-sky-300' : 'fill-sky-400'}
                        rx={1.5}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          ) : (
            <g>
              {/* Baseline dashed curve if prepayments exist */}
              {hasPrepayments && baselineBalancePoints && (
                <polyline
                  fill="none"
                  points={baselineBalancePoints}
                  className="stroke-slate-400 dark:stroke-slate-500"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />
              )}
              {/* Area under balance curve */}
              {balancePoints && (
                <polygon
                  points={`${padLeft},${padTop + plotH} ${balancePoints} ${
                    padLeft + plotW
                  },${padTop + plotH}`}
                  className="fill-emerald-500/12 dark:fill-emerald-500/15"
                />
              )}
              {/* Primary balance curve */}
              <polyline
                fill="none"
                points={balancePoints}
                className="stroke-emerald-500"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {/* Interactive dots */}
              {annualSummary.map((r, idx) => {
                const x =
                  annualSummary.length === 1
                    ? padLeft + plotW / 2
                    : padLeft + (idx / (annualSummary.length - 1)) * plotW;
                const y = padTop + plotH * (1 - r.endingBalance / maxBalance);
                const isHovered = hoveredIdx === idx;
                return (
                  <g
                    key={r.yearIndex}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x - barStep / 2}
                      y={padTop}
                      width={barStep}
                      height={plotH}
                      fill="transparent"
                    />
                    {isHovered && (
                      <line
                        x1={x}
                        x2={x}
                        y1={padTop}
                        y2={padTop + plotH}
                        className="stroke-slate-400/50 dark:stroke-slate-600"
                        strokeDasharray="3 3"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 5 : 2.5}
                      className="fill-emerald-500 stroke-white dark:stroke-slate-950"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* X-axis labels */}
          {annualSummary.map((row, idx) => {
            const stepLabel = annualSummary.length > 18 ? 4 : annualSummary.length > 10 ? 2 : 1;
            const show =
              idx === 0 ||
              idx === annualSummary.length - 1 ||
              idx % stepLabel === 0;
            if (!show) return null;
            const x =
              mode === 'flows'
                ? padLeft + barStep * idx + barStep / 2
                : annualSummary.length === 1
                ? padLeft + plotW / 2
                : padLeft + (idx / (annualSummary.length - 1)) * plotW;
            return (
              <text
                key={`lbl-${row.yearIndex}`}
                x={x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {row.calendarYear}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-400 pt-1">
        {mode === 'flows' ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              Quota Capitale
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
              Quota Interessi
            </span>
            {hasPrepayments && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-400" />
                Estinzioni Anticipate
              </span>
            )}
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
              Debito Residuo Effettivo
            </span>
            {hasPrepayments && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-400 inline-block" />
                Debito Base (senza extra)
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};
