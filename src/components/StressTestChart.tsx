import React, { useState } from 'react';
import type { StressTestPoint } from '../types/mortgage';
import { formatEUR, formatPct } from '../utils/mortgageMath';

interface StressTestChartProps {
  points: StressTestPoint[];
  netMonthlyIncome: number;
}

export const StressTestChart: React.FC<StressTestChartProps> = ({
  points,
  netMonthlyIncome,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 560;
  const height = 220;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const sustainabilityThreshold = netMonthlyIncome > 0 ? netMonthlyIncome * 0.33 : 0;
  const maxInstallment = Math.max(
    ...points.map((p) => p.firstInstallment),
    sustainabilityThreshold * 1.08,
    500
  );
  const minInstallment = Math.min(...points.map((p) => p.firstInstallment)) * 0.8;
  const range = Math.max(100, maxInstallment - minInstallment);

  const getY = (val: number) =>
    padTop + plotH * (1 - (val - minInstallment) / range);

  const barStep = plotW / Math.max(1, points.length);
  const barW = Math.min(34, barStep * 0.58);

  const thresholdY =
    sustainabilityThreshold > 0 ? getY(sustainabilityThreshold) : null;

  const activePoint =
    hoveredIdx !== null
      ? points[hoveredIdx]
      : points.find((p) => p.bps === 0) ?? points[0];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Stress Test Tassi (Euribor / IRS)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Impatto sulla rata mensile rispetto alla soglia prudenziale del 33% sul reddito
          </p>
        </div>
        {activePoint && (
          <div className="text-right shrink-0">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Scenario {activePoint.label} ({formatPct(activePoint.effectiveTan)})
            </span>
            <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatEUR(activePoint.firstInstallment, 2)}/mese
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label="Grafico stress test variazione tassi"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {[0, 0.5, 1].map((frac) => {
          const val = minInstallment + range * frac;
          const y = padTop + plotH * (1 - frac);
          return (
            <g key={frac}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {Math.round(val)}€
              </text>
            </g>
          );
        })}

        {points.map((pt, idx) => {
          const cx = padLeft + barStep * idx + barStep / 2;
          const x = cx - barW / 2;
          const y = getY(pt.firstInstallment);
          const h = Math.max(4, padTop + plotH - y);
          const isBase = pt.bps === 0;
          const isOver = pt.dtiRatio > 33;
          const isHovered = hoveredIdx === idx;

          let fillClass = 'fill-slate-400/70 dark:fill-slate-600';
          if (isBase) fillClass = 'fill-emerald-500';
          else if (isOver) fillClass = 'fill-rose-500/85';
          else if (pt.bps > 0) fillClass = 'fill-amber-500/80';
          else fillClass = 'fill-sky-500/80';

          return (
            <g
              key={pt.bps}
              onMouseEnter={() => setHoveredIdx(idx)}
              className="cursor-pointer"
            >
              <rect
                x={padLeft + barStep * idx}
                y={padTop}
                width={barStep}
                height={plotH}
                fill="transparent"
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={2.5}
                className={`${fillClass} transition-opacity ${
                  isHovered ? 'opacity-100' : 'opacity-90'
                }`}
              />
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className={`font-mono text-[10px] ${
                  isBase
                    ? 'fill-emerald-600 dark:fill-emerald-400 font-semibold'
                    : 'fill-slate-400 dark:fill-slate-500'
                }`}
              >
                {pt.bps === 0 ? 'Base' : `${pt.bps > 0 ? '+' : ''}${pt.bps}`}
              </text>
            </g>
          );
        })}

        {thresholdY !== null &&
          thresholdY >= padTop &&
          thresholdY <= padTop + plotH && (
            <g>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={thresholdY}
                y2={thresholdY}
                className="stroke-[#0A2463] dark:stroke-blue-400"
                strokeWidth="1.75"
                strokeDasharray="4 3"
              />
              <text
                x={width - padRight}
                y={thresholdY - 6}
                textAnchor="end"
                paintOrder="stroke"
                strokeWidth="3"
                strokeLinejoin="round"
                className="fill-[#0A2463] dark:fill-blue-300 stroke-white dark:stroke-slate-900 font-mono text-[10px] font-semibold"
              >
                Soglia 33% ({formatEUR(sustainabilityThreshold)})
              </text>
            </g>
          )}
      </svg>
    </div>
  );
};
